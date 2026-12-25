import Anthropic from '@anthropic-ai/sdk';
import { createClaudeClient, analyzeWithClaude, parseClaudeJSON } from './claude-client';
import { numberInRange, parseSuggestions } from './llm-json';
import { detectSlopHeuristic, type SlopResult } from './slop-detector';
import { buildSlopAnalysisPrompt } from './prompts/slop-analysis';
import { buildHookQualityPrompt, type HookQualityResult } from './prompts/hook-quality';
import { buildHookSuggestionsPrompt } from './prompts/hook-suggestions';
import type { RuleResult } from '@reach/shared-types';

export interface ServerAnalysisResult {
  slopScore: number;
  slopVerdict: string;
  hookQuality: HookQualityResult | null;
  hookSuggestions: string[];
  serverRuleResults: RuleResult[];
}

/**
 * Heuristic and model slop scores averaged. The heuristic stands alone when
 * the model's reply has no usable 0-100 `score`.
 */
export function mergeSlopScore(heuristicScore: number, modelReply: string | null): number {
  const reply = parseClaudeJSON<{ score?: unknown }>(modelReply);
  const modelScore = numberInRange(reply?.score, 0, 100);
  return modelScore === null ? heuristicScore : Math.round((heuristicScore + modelScore) / 2);
}

/**
 * The model's hook rating, or null when the reply has no usable 1-10
 * `overall`. Without this check a reply that omits the score reads as a weak
 * hook and costs the draft points.
 */
export function parseHookQuality(modelReply: string | null): HookQualityResult | null {
  const reply = parseClaudeJSON<Partial<HookQualityResult>>(modelReply);
  const overall = numberInRange(reply?.overall, 1, 10);
  if (!reply || overall === null) return null;
  return {
    ...reply,
    overall,
    feedback: typeof reply.feedback === 'string' ? reply.feedback : '',
    hook_type: typeof reply.hook_type === 'string' ? reply.hook_type : 'generic',
  } as HookQualityResult;
}

export class AIAnalyzer {
  private client: Anthropic;
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
    this.client = createClaudeClient(apiKey);
  }

  async analyzeSlop(text: string): Promise<SlopResult> {
    // 1. Run heuristic first (fast, always available)
    const heuristic = detectSlopHeuristic(text);

    // 2. If heuristic score > 30, also run Claude for confirmation
    if (heuristic.score > 30) {
      const prompt = buildSlopAnalysisPrompt(text);
      const response = await analyzeWithClaude(this.client, prompt.system, prompt.user);
      const score = mergeSlopScore(heuristic.score, response);
      return { ...heuristic, score, verdict: this.getVerdict(score) };
    }

    return heuristic;
  }

  async assessHookQuality(text: string): Promise<HookQualityResult | null> {
    const prompt = buildHookQualityPrompt(text);
    const response = await analyzeWithClaude(this.client, prompt.system, prompt.user);
    return parseHookQuality(response);
  }

  async generateHookSuggestions(text: string, lang?: 'tr' | 'en'): Promise<string[]> {
    const prompt = buildHookSuggestionsPrompt(text, lang);

    // Use fetch directly (SDK has connection issues on Vercel serverless)
    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-haiku-4-5-20251001',
          max_tokens: 512,
          temperature: 0.3,
          system: prompt.system,
          messages: [{ role: 'user', content: prompt.user }],
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Anthropic API ${response.status}: ${errText.substring(0, 200)}`);
      }

      const data = await response.json();
      return parseSuggestions(data.content?.[0]?.text);
    } catch (error) {
      throw new Error('Claude hook suggestions failed: ' + (error instanceof Error ? error.message : String(error)));
    }
  }

  async fullAnalysis(text: string): Promise<ServerAnalysisResult> {
    // Run all checks in parallel
    const [slopResult, hookQuality, hookSuggestions] = await Promise.all([
      this.analyzeSlop(text),
      this.assessHookQuality(text),
      // Rewrites are an extra: a failed call must not discard the two checks.
      this.generateHookSuggestions(text).catch((): string[] => []),
    ]);

    // Convert AI results to RuleResult format for merging
    const serverRuleResults: RuleResult[] = [];

    // AI Slop as a server rule result
    if (slopResult.score > 20) {
      serverRuleResults.push({
        ruleId: 'server-ai-slop',
        triggered: true,
        points: -Math.round(slopResult.score / 10), // -2 to -10 based on score
        severity: slopResult.score > 60 ? 'critical' : 'warning',
        suggestion: `AI Slop Score: ${slopResult.score}/100 (${slopResult.verdict}). ${slopResult.matches.length} AI patterns detected.`,
      });
    }

    // Hook quality as a server rule result
    if (hookQuality) {
      const hookPoints = hookQuality.overall >= 7 ? 8 : hookQuality.overall >= 5 ? 4 : -2;
      serverRuleResults.push({
        ruleId: 'server-hook-quality',
        triggered: true,
        points: hookPoints,
        severity: hookQuality.overall >= 7 ? 'positive' : hookQuality.overall >= 5 ? 'info' : 'warning',
        suggestion: hookQuality.feedback || `Hook quality: ${hookQuality.overall}/10 (${hookQuality.hook_type})`,
      });
    }

    return {
      slopScore: slopResult.score,
      slopVerdict: slopResult.verdict,
      hookQuality,
      hookSuggestions,
      serverRuleResults,
    };
  }

  private getVerdict(score: number): SlopResult['verdict'] {
    if (score <= 20) return 'natural';
    if (score <= 40) return 'mild';
    if (score <= 60) return 'moderate';
    if (score <= 80) return 'high';
    return 'obvious';
  }
}
