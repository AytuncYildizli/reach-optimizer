import type { Suggestion } from './analysis';

/**
 * "Does this read as if AI wrote it?" for one post.
 *
 * Nothing can tell who wrote a short post, so the answer is about how it reads,
 * and it comes with changes the author can make. The signs follow Wikipedia's
 * "Signs of AI writing" and how posts by current models differ from posts
 * written before ChatGPT existed.
 */
export const AI_CHECK_SYSTEM = `You tell the author of an X post whether it reads as if AI wrote it, and what to change so that it sounds like them. Judge the text. You cannot know who wrote it.

Signs that it reads like AI. One alone is weak, several together are strong:
- A contrast frame: "it's not X, it's Y", "X isn't the problem. Y is."
- A tidy lesson, moral or aphorism as the last line: "Sometimes the best X is Y", "Small numbers, big lessons."
- Three parallel items, or a run of clipped parallel sentences for drama: "Nobody noticed. Nothing broke."
- An even rhythm, with every sentence about the same length and equally polished.
- A stock hook or closer: "Here's the thing", "Let that sink in", "What's your take?"
- A story with no detail that only this author could know, such as a name, a place, an object or an odd moment. Round, convenient numbers do not count as detail.
- Everything balanced, reasonable and a little uplifting. Nothing petty, odd, funny at the author's own cost, or risky to say.
- Stock words: delve, leverage, foster, seamless, robust, landscape, testament, multifaceted, quietly, "matters", and their equivalents in the language of the post.
- Chat leftovers: "You're absolutely right", an emoji in front of every list item, markdown.

These are not signs of AI: correct grammar, formal tone, a dash, a list, an emoji, a question, mistakes of a second-language writer. People also wrote list posts, thread openers, announcements and motivational lines long before AI; dull is not the same as AI. Lower case and typos do not prove a person wrote it.

Signs of a person: a detail nobody would invent, an opinion that costs something, a joke or an aside, uneven rhythm, slang of a real community, a thought left open.

Score 0 to 100: 0 to 30 reads like a person, 31 to 60 has some signs, 61 to 100 reads like AI. Most posts that people write score under 30.

For a score above 30, give 1 or 2 changes, the most useful first. In each, quote the exact words from the post, then say in one sentence of at most 15 words what the author should do with them: cut them, say them the way they would to a friend, or replace them with a real detail. When a detail is missing, ask the author for it. Never make one up and do not offer help. Write the changes in the language of the post.

Return ONLY JSON: {"slopScore": 0, "changes": [{"quote": "", "do": ""}]}`;

/**
 * Up to `person` a post reads like a person wrote it, up to `signs` it has some
 * signs of AI, above that it reads like AI. The prompt names the same numbers.
 * The panel, the tip and the server's own check all use these limits, so one
 * score never gets two verdicts.
 */
export const AI_CHECK_LIMITS = { person: 30, signs: 60 } as const;

export function aiCheckPrompt(post: string): string {
  return `Post:\n"""\n${post}\n"""`;
}

export interface AiCheck {
  score: number;
  changes: Array<{ quote: string; do: string }>;
}

/** Null when the answer is not the JSON that was asked for. */
export function parseAiCheck(answer: string): AiCheck | null {
  try {
    const raw = JSON.parse(answer.slice(answer.indexOf('{'), answer.lastIndexOf('}') + 1));
    if (typeof raw.slopScore !== 'number' || !Number.isFinite(raw.slopScore)) return null;
    const changes = (Array.isArray(raw.changes) ? raw.changes : [])
      .filter((c: { quote?: unknown; do?: unknown } | null) => typeof c?.quote === 'string' && typeof c.do === 'string' && c.do.trim())
      .slice(0, 2);
    return { score: Math.max(0, Math.min(100, Math.round(raw.slopScore))), changes };
  } catch {
    return null;
  }
}

/** The tip for the panel. A post that reads like a person gets none. */
export function aiCheckTip({ score, changes }: AiCheck): Suggestion | null {
  if (score <= AI_CHECK_LIMITS.person || changes.length === 0) return null;
  return {
    ruleId: 'server-ai-slop',
    severity: score > AI_CHECK_LIMITS.signs ? 'warning' : 'info',
    title: 'AI check',
    description: changes.map((c) => (c.quote ? `"${c.quote}": ${c.do}` : c.do)).join('\n'),
  };
}
