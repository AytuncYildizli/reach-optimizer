import Anthropic from '@anthropic-ai/sdk';
import { CLAUDE_REQUEST, claudeText } from '@reach/shared-types';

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

// Helper to parse JSON from Claude response (handles markdown code blocks)
export function parseClaudeJSON<T>(response: string | null): T | null {
  if (!response) return null;
  try {
    // Strip markdown code blocks if present
    const cleaned = response.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(cleaned) as T;
  } catch {
    console.error('[ReachOS] Failed to parse Claude JSON response');
    return null;
  }
}
