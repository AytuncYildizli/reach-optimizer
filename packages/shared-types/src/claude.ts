/**
 * The one place that says which Claude model the AI features use and how.
 *
 * Haiku 5.5 thinks before it answers and the thinking counts toward
 * `max_tokens`, so the limit leaves room for both. It rejects `temperature`.
 */
export const CLAUDE_REQUEST = {
  model: 'claude-haiku-5-5',
  max_tokens: 4096,
  output_config: { effort: 'low' },
} as const;

/**
 * The answer text of a Messages API response. The first content block can be a
 * thinking block, so blocks are picked by type. Empty when there is no answer,
 * for example when the model declined.
 */
export function claudeText(message: unknown): string {
  const content = (message as { content?: Array<{ type?: string; text?: string }> } | null)?.content;
  if (!Array.isArray(content)) return '';
  return content
    .filter((block) => block.type === 'text')
    .map((block) => block.text ?? '')
    .join('');
}
