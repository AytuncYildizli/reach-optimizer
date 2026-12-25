import Anthropic from '@anthropic-ai/sdk';
import { extractJson, isJsonObject } from './llm-json';

export function createClaudeClient(apiKey: string): Anthropic {
  return new Anthropic({ apiKey });
}

export interface ClaudeAnalysisOptions {
  maxTokens?: number;
  temperature?: number;
  timeoutMs?: number;
}

export async function analyzeWithClaude(
  client: Anthropic,
  systemPrompt: string,
  userPrompt: string,
  options: ClaudeAnalysisOptions = {}
): Promise<string | null> {
  const { maxTokens = 512, temperature = 0.3, timeoutMs = 25000 } = options;

  try {
    const response = await Promise.race([
      client.messages.create({
        model: 'claude-haiku-4-5-20251001' as string,
        max_tokens: maxTokens,
        temperature,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      }),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Claude API timeout')), timeoutMs)
      ),
    ]);

    // Extract text from response
    const textBlock = response.content.find(b => b.type === 'text');
    return textBlock?.text ?? null;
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
