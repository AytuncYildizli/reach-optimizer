import Anthropic from '@anthropic-ai/sdk';
import { CLAUDE_REQUEST, claudeText } from '@reach/shared-types';
import { extractJson, isJsonObject } from './llm-json';

export function createClaudeClient(apiKey: string): Anthropic {
  return new Anthropic({ apiKey });
}

export interface ClaudeAnalysisOptions {
  timeoutMs?: number;
}

export async function analyzeWithClaude(
  client: Anthropic,
  systemPrompt: string,
  userPrompt: string,
  options: ClaudeAnalysisOptions = {}
): Promise<string | null> {
  const { timeoutMs = 25000 } = options;

  try {
    const response = await Promise.race([
      client.messages.create({
        ...CLAUDE_REQUEST,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      }),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Claude API timeout')), timeoutMs)
      ),
    ]);

    return claudeText(response) || null;
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('[ReachOS] Claude API error:', msg);
    // In debug mode, throw so callers can surface the error
    if (process.env.NODE_ENV !== 'production') {
      throw error;
    }
    return null; // Graceful degradation in production
  }
}

/**
 * The JSON object in a Claude reply, tolerating code fences and surrounding
 * prose. Its fields are not checked: callers validate the ones they read.
 */
export function parseClaudeJSON<T>(response: string | null): T | null {
  if (!response) return null;
  const parsed = extractJson(response, isJsonObject);
  if (parsed === null) {
    console.error('[ReachOS] Failed to parse Claude JSON response');
    return null;
  }
  return parsed as T;
}
