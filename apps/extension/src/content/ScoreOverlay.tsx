import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { AnalysisResult, ScoreTier, SignalBucket, SignalName, SignalScore, Suggestion, TrendingAlignment, AccountHealth, ReachForecast as ReachForecastType, WhatIfScenario } from "@reach/shared-types";
import { AI_CHECK_LIMITS, postLength } from "@reach/shared-types";
import { buildTimingData, SCORING_CONTRACT } from "@reach/rules-engine";
// Composer engine (with learned weights) scores auto-optimize variations client-side
import { composerEngine as localEngine } from "./learned-weights";
import { getLocale, scenarioLabel, signalName, t, timeIn, tipText } from "./i18n";
import { computeForecast, formatNumber } from "./forecast-engine";
import { AI_ICON, SIGNAL_ICONS } from "./signal-icons";

/** The model sees the tweet, so it knows the language better than a guess in code would. */
const SAME_LANGUAGE = 'Write in the language the original tweet is written in, whatever it is. Never translate it. A few English product names or terms do not make a tweet English. X counts Chinese, Japanese and Korean characters twice, so halve every length limit for these languages.';

/** Whether `text` is still the draft on screen. An answer about an older draft must not show up under the new one. */
function useIsOnScreen(text: string): () => boolean {
  const latest = useRef<string | null>(text);
  latest.current = text;
  // Without a panel there is no draft, so a late answer must not reach the clipboard either.
  useEffect(() => () => { latest.current = null; }, []);
  return () => latest.current === text;
}

/** Only without a key of the user's own may a draft go to the server. */
function hasNoKey(response: { noKey?: boolean } | undefined): boolean {
  return response?.noKey === true;
}

/** What to say when the server gave nothing. It answers 401 to everyone who is not signed in. */
function serverProblem(response: { status?: number } | undefined): string {
  return t(response?.status === 401 ? 'needKey' : 'serverNoAnswer');
}

/** The first suggestion in an AI answer. Undefined when there is no text in it. */
function firstSuggestion(suggestions: unknown): string | undefined {
  const [first] = Array.isArray(suggestions) ? suggestions : [];
  return typeof first === 'string' && first.trim() ? first : undefined;
}

// ---------------------------------------------------------------------------
// AutoOptimizeSection — score-aware optimization with client-side scoring
// Uses user's own Anthropic key (BYOK) or falls back to server.
// ---------------------------------------------------------------------------
function AutoOptimizeSection({
  text,
  originalScore,
  hasMedia,
  mediaType,
  isQuoteTweet,
  quotedMediaType,
}: {
  text: string;
  originalScore: number;
  hasMedia?: boolean;
  mediaType?: 'image' | 'video' | 'gif' | 'poll';
  isQuoteTweet?: boolean;
  quotedMediaType?: 'image' | 'video' | 'gif' | 'poll';
}) {
  const [results, setResults] = useState<{ text: string; score: number }[]>([]);
  const [loading, setLoading] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [alreadyGood, setAlreadyGood] = useState(false);
  // Local baseline used both for filtering variations AND for the displayed
  // delta. The `originalScore` prop may include the server's AI/trending
  // delta; variations are scored locally without those, so comparing against
  // the local baseline is the apples-to-apples comparison.
  const [localBaseline, setLocalBaseline] = useState<number>(originalScore);

  const reset = () => { setLoading(false); setResults([]); setProblem(null); setAlreadyGood(false); };
  useEffect(reset, [text]);
  const isOnScreen = useIsOnScreen(text);

  const handleOptimize = async () => {
    reset();
    setLoading(true);

    // 1. Score original with correct context
    const originalResult = localEngine.evaluate({ text, platform: 'x', isThread: false, hasMedia: !!hasMedia, mediaType, isQuoteTweet, quotedMediaType });
    const origScore = originalResult.score;
    setLocalBaseline(origScore);

    // 2. Find failing rules to tell the AI what to fix
    const failingRules = originalResult.suggestions
      .filter(s => s.severity === 'critical' || s.severity === 'warning')
      .map(s => s.description)
      .slice(0, 5);

    const failingContext = failingRules.length > 0
      ? `\n\nTHIS TWEET LOSES POINTS ON:\n${failingRules.map((r, i) => `${i + 1}. ${r}`).join('\n')}\nFix these specific issues in your rewrites.`
      : '';

    const systemPrompt = `You edit X posts for their author. You rearrange what is there so that more people stop and read. You NEVER add new information.

RULES:
- Voice: the author's own. Keep their casing, slang, humour, punctuation habits and level of formality. If the post is casual, stay casual
- Hook: open with the most specific or surprising thing that is already in the post
- Length: about as long as the original, under 280 characters
- End where the thought ends. No moral, no summary, no slogan, no request to comment
- A question is fine only when the author would really want the answer
- Avoid the shapes that make a post read like AI: "it's not X, it's Y", three parallel items, runs of clipped sentences, a tidy lesson at the end
- No emoji unless the original has one, no hashtags
- NEVER invent new facts, numbers, or claims not in the original
- PRESERVE the original message and framing
- ${SAME_LANGUAGE}

Return ONLY valid JSON.`;

    const userPrompt = `Rewrite this tweet 3 ways, in its own language.

RULES:
1. PRESERVE the original message, analogies, and framing
2. NEVER invent new facts or numbers not in the original
3. Only change: word order, sentence structure, hook placement, ending
4. Each rewrite under 280 chars
${failingContext}

V1: Open with the strongest or strangest detail
V2: Open with a question only if the post answers it, otherwise open in the middle of the story
V3: The shortest version that still says it

Original tweet: "${text.replace(/"/g, '\\"')}"

Return JSON: {"suggestions": ["v1", "v2", "v3"]}`;

    try {
      // Try BYOK first (direct Anthropic call via service worker)
      chrome.runtime.sendMessage(
        {
          type: 'DIRECT_ANTHROPIC',
          systemPrompt,
          userPrompt,
        },
        (response) => {
          const lost = chrome.runtime.lastError;
          if (!isOnScreen()) return;

          if (!lost && response?.ok && response.data?.text) {
            processAiResponse(response.data.text, origScore);
          } else if (hasNoKey(response)) {
            // Fallback: try server
            chrome.runtime.sendMessage(
              { type: 'API_REQUEST', endpoint: '/api/tweets/auto-optimize', method: 'POST',
                body: {
                  content: text,
                  maxRounds: 2,
                  // Pass full composer context so server scores original +
                  // variants with the same media/quote state the client used.
                  // Otherwise variants miss vqv (video) or quoted_click/
                  // quoted_vqv (quote tweets) and get filtered out as
                  // "not better than original".
                  hasMedia: !!hasMedia,
                  mediaType: hasMedia ? (mediaType ?? 'image') : undefined,
                  isQuoteTweet: !!isQuoteTweet,
                  quotedMediaType,
                } },
              (serverResponse) => {
                const lost = chrome.runtime.lastError;
                if (!isOnScreen()) return;
                setLoading(false);
                if (!lost && serverResponse?.ok && serverResponse.data?.success) {
                  const serverResults = serverResponse.data.data.rounds
                    .flatMap((r: { alternatives: { text: string; score: number }[] }) => r.alternatives)
                    .filter((v: { score: number }) => v.score >= origScore)
                    .sort((a: { score: number }, b: { score: number }) => b.score - a.score)
                    .slice(0, 3);
                  if (serverResults.length === 0) {
                    setAlreadyGood(true);
                  } else {
                    setResults(serverResults);
                  }
                } else {
                  setProblem(serverProblem(serverResponse));
                }
              }
            );
          } else {
            setLoading(false);
            setProblem(t('aiNoAnswer'));
          }
        }
      );
    } catch {
      // The extension was reloaded.
      setLoading(false);
      setProblem(t('aiNoAnswer'));
    }

    function processAiResponse(rawText: string, baseScore: number) {
      try {
        const cleaned = rawText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        const parsed = JSON.parse(cleaned);
        const suggestions: string[] = (parsed.suggestions || []).filter(
          (s: unknown) => typeof s === 'string' && s.length > 10 && postLength(s) <= 280
        );
        if (suggestions.length === 0) throw new Error('No usable rewrite');

        // Score each variation CLIENT-SIDE with correct hasMedia context
        const scored = suggestions.map(s => ({
          text: s,
          score: localEngine.evaluate({ text: s, platform: 'x', isThread: false, hasMedia: !!hasMedia, mediaType, isQuoteTweet, quotedMediaType }).score,
        }));

        // Never show a result that scores lower than the original, or the original itself
        const better = scored
          .filter(s => s.score >= baseScore && s.text.trim() !== text.trim())
          .sort((a, b) => b.score - a.score);

        setLoading(false);
        if (better.length === 0) {
          setAlreadyGood(true);
        } else {
          setResults(better);
        }
      } catch {
        setLoading(false);
        setProblem(t('aiNoAnswer'));
      }
    }
  };

  return (
    <>
      <button
        className="reachos-btn primary"
        onClick={handleOptimize}
        disabled={loading || text.trim().length < 10}
      >
        {loading ? t('writing') : results.length > 0 || alreadyGood ? t('rewriteAgain') : t('rewrite')}
      </button>
      {alreadyGood && (
        <p className="reachos-tool-result">
          <strong>{t('alreadyStrong')}</strong> {t('alreadyStrongDetail')}
        </p>
      )}
      {problem && <p className="reachos-tool-result" role="status">{problem}</p>}
      {results.length > 0 && (
        <div className="reachos-tool-result">
          {results.map((s) => (
            <CopyCard key={s.text} text={s.text} title={`${s.score}`} note={s.score > localBaseline ? `+${s.score - localBaseline} ${t('vsYours')}` : undefined} />
          ))}
        </div>
      )}
    </>
  );
}

/** A generated text. Clicking it copies it. */
function CopyCard({ text, title, note, copiedAtStart = false }: { text: string; title?: string; note?: string; copiedAtStart?: boolean }) {
  const [copied, setCopied] = useState(copiedAtStart);
  return (
    <button
      className="reachos-copy-card"
      onClick={() => { navigator.clipboard.writeText(text).then(() => setCopied(true), () => {}); }}
    >
      {title && <span className="reachos-row"><strong>{title}</strong><span className="reachos-gain">{note}</span></span>}
      <span>{text}</span>
      <span className="reachos-link">{copied ? t('copied') : t('copy')}</span>
    </button>
  );
}

// ---------------------------------------------------------------------------
// ReplyCoachBanner — notifies user about unanswered replies
// ---------------------------------------------------------------------------
function ReplyCoachBanner() {
  const [replyData, setReplyData] = useState<{ count: number; tweets: number } | null>(null);
  const [replySuggestions, setReplySuggestions] = useState<string[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const handler = (e: CustomEvent) => {
      setReplyData(e.detail);
    };
    window.addEventListener('reachos-reply-coach', handler as EventListener);
    return () => window.removeEventListener('reachos-reply-coach', handler as EventListener);
  }, []);

  const handleGetReplies = () => {
    setLoading(true);
    setProblem(null);
    const fail = (response?: { status?: number }) => { setLoading(false); setProblem(serverProblem(response)); };
    try {
      chrome.runtime.sendMessage(
        { type: 'API_REQUEST', endpoint: '/api/tweets/reply-suggestions', method: 'POST',
          body: { context: 'Reply to engaged followers to boost algorithm distribution' } },
        (response) => {
          if (chrome.runtime.lastError || !response?.ok || !response.data?.success) { fail(response); return; }
          setLoading(false);
          setReplySuggestions(response.data.suggestions);
        }
      );
    } catch {
      // The extension was reloaded.
      fail();
    }
  };

  if (!replyData || replyData.count === 0) return null;

  return (
    <div className="reachos-section">
      <p>{t('replyCoach', { n: replyData.count, m: replyData.tweets })}</p>
      {replySuggestions.length === 0 ? (
        <button className="reachos-btn" onClick={handleGetReplies} disabled={loading}>
          {loading ? t('writing') : t('getReplyIdeas')}
        </button>
      ) : (
        replySuggestions.map((s) => <CopyCard key={s} text={s} />)
      )}
      {problem && <p className="reachos-tool-result" role="status">{problem}</p>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// SelfReplyGenerator — generates a self-reply to kickstart conversations
// ---------------------------------------------------------------------------
function SelfReplyGenerator({ text }: { text: string }) {
  const [selfReply, setSelfReply] = useState<{ text: string; copied: boolean } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const isOnScreen = useIsOnScreen(text);

  const handleGenerate = () => {
    setLoading(true);
    setProblem(null);
    const finish = async (reply: string | undefined, otherwise: string) => {
      // Chrome refuses this when the user has gone to another tab or window.
      const copied = !!reply && (await navigator.clipboard.writeText(reply).then(() => true, () => false));
      if (!isOnScreen()) return;
      setLoading(false);
      if (reply) setSelfReply({ text: reply, copied });
      else setProblem(otherwise);
    };

    // Try BYOK first (direct Anthropic)
    try {
      chrome.runtime.sendMessage(
        {
          type: 'DIRECT_ANTHROPIC',
          systemPrompt: `You write self-replies for X/Twitter. A self-reply is the FIRST reply the author posts under their own tweet. ${SAME_LANGUAGE} Return ONLY valid JSON.`,
          userPrompt: `Write 1 self-reply for this tweet. RULES:
1. SAME LANGUAGE as the original
2. Reference a SPECIFIC concept from the original tweet
3. Add a thought, a joke or a question about something that is already in the tweet. NEVER make up an event, a number or a person
4. Under 200 characters, no emoji unless original has them
5. Sound like the author continuing their thought, in the same casing and tone

Original tweet: "${text.replace(/"/g, '\\"')}"

Return JSON: {"suggestions": ["self-reply"]}`,
        },
        (response) => {
          const lost = chrome.runtime.lastError;
          if (!isOnScreen()) return;
          // With a key of their own, the user was told that nothing goes to the server.
          if (!hasNoKey(response)) {
            let reply: string | undefined;
            try {
              const cleaned = (lost ? '' : response?.data?.text ?? '').replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
              reply = firstSuggestion(JSON.parse(cleaned).suggestions);
            } catch { /* no usable answer */ }
            void finish(reply, t('aiNoAnswer'));
            return;
          }

          // Fallback to server
          chrome.runtime.sendMessage(
            { type: 'API_REQUEST', endpoint: '/api/suggest', method: 'POST',
              body: { content: text, type: 'self-reply' } },
            (serverResponse) => {
              const lost = chrome.runtime.lastError;
              if (!isOnScreen()) return;
              void finish(!lost && serverResponse?.ok ? firstSuggestion(serverResponse.data?.suggestions) : undefined, serverProblem(serverResponse));
            }
          );
        }
      );
    } catch {
      // The extension was reloaded.
      void finish(undefined, t('aiNoAnswer'));
    }
  };

  // Reset when text changes
  useEffect(() => { setLoading(false); setSelfReply(null); setProblem(null); }, [text]);

  if (!text || text.length < 20) return null;

  return (
    <>
      <button className="reachos-btn" onClick={handleGenerate} disabled={loading}>
        {loading ? t('writing') : t('firstReply')}
      </button>
      {problem && <p className="reachos-tool-result" role="status">{problem}</p>}
      {selfReply && (
        <div className="reachos-tool-result">
          <p>{t('firstReplyHint')}</p>
          <CopyCard key={selfReply.text} text={selfReply.text} copiedAtStart={selfReply.copied} />
        </div>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// TimingIndicator — shows best posting time below the score
// ---------------------------------------------------------------------------
function TimingIndicator() {
  // Worked out here: the server must not hear from people who are not signed in.
  const [timing] = useState(() => {
    try {
      return buildTimingData(Intl.DateTimeFormat().resolvedOptions().timeZone);
    } catch {
      // A browser that does not know its time zone says "Etc/Unknown".
      return null;
    }
  });
  if (!timing) return null;
  const { currentStatus, message } = timing;
  return <span className={currentStatus === 'good_now' ? 'reachos-good' : undefined}>{timingText(currentStatus, message)}</span>;
}

/** The message is an English sentence. Rebuild the known ones in the panel language. */
function timingText(status: ReturnType<typeof buildTimingData>['currentStatus'], message: string): string {
  if (status === 'good_now') return t('goodTimeNow');
  const when = timeIn(message);
  return when ? t('bestTime', { when }) : message;
}

// ---------------------------------------------------------------------------
// ScoreRing — idle button and minimized score
// ---------------------------------------------------------------------------
const TIER_COLORS: Record<ScoreTier, string> = {
  critical: "#f4212e",
  below_average: "#ffd400",
  good: "#00ba7c",
  excellent: "#00ba7c",
  perfect: "#1d9bf0",
};

const RING_LENGTH = 2 * Math.PI * 22;

function ScoreRing({ analysis }: { analysis: AnalysisResult | null }) {
  // Without a score the ring is the extension icon.
  const share = analysis ? analysis.score / 100 : 0.65;
  return (
    <span className="reachos-ring">
      <svg aria-hidden="true" viewBox="0 0 52 52" fill="none" strokeWidth="4.5">
        <circle cx="26" cy="26" r="22" stroke="#2f3336" />
        <circle
          className="reachos-ring-fill"
          cx="26" cy="26" r="22"
          stroke={analysis ? TIER_COLORS[analysis.tier] : '#00ba7c'}
          strokeDasharray={`${share * RING_LENGTH} ${RING_LENGTH}`}
          transform="rotate(-90 26 26)"
        />
      </svg>
      {analysis && <span className="reachos-ring-number"><AnimatedScore value={analysis.score} /></span>}
    </span>
  );
}

// ---------------------------------------------------------------------------
// ScoreWaves — the score as reach: the higher it is, the more waves light up
// ---------------------------------------------------------------------------
const WAVES = Array.from({ length: 16 }, (_, i) => i);

function ScoreWaves({ score }: { score: number }) {
  return (
    <div className="reachos-waves" role="img" aria-label={t('scoreLabel', { n: score })}>
      <span className={score > 99 ? 'reachos-long' : undefined}>
        {/* The hidden final score sets the size, so the waves fit it and stay still while the number counts. */}
        <span className="reachos-final" aria-hidden="true">{score}</span>
        {WAVES.map((i) => <i key={i} style={{ '--wave': i } as CSSProperties} />)}
        <b><AnimatedScore value={score} /></b>
      </span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// AnimatedScore — counts up/down when score changes
// ---------------------------------------------------------------------------
function AnimatedScore({ value }: { value: number }) {
  const [displayed, setDisplayed] = useState(value);

  useEffect(() => {
    const diff = value - displayed;
    if (diff === 0) return;
    const step = diff > 0 ? 1 : -1;
    const interval = setInterval(() => {
      setDisplayed((prev) => {
        const next = prev + step;
        if ((step > 0 && next >= value) || (step < 0 && next <= value)) {
          clearInterval(interval);
          return value;
        }
        return next;
      });
    }, 20);
    return () => clearInterval(interval);
  }, [value]);

  return <>{displayed}</>;
}

// ---------------------------------------------------------------------------
// Buckets — points per signal group
// ---------------------------------------------------------------------------
const BUCKETS: SignalBucket[] = ['engagement', 'curiosity', 'dwell', 'risk'];

function Buckets({ signalScores, applicable }: {
  signalScores: Record<SignalName, SignalScore>;
  applicable: SignalName[];
}) {
  return (
    <dl className="reachos-buckets">
      {BUCKETS.map((bucket) => {
        const value = applicable
          .map((name) => signalScores[name])
          .filter((s) => s.bucket === bucket)
          .reduce((sum, s) => sum + s.score, 0);
        return (
          <div key={bucket}>
            <dt className="reachos-muted">{t(bucket)}</dt>
            <dd className={value < 0 ? 'reachos-bad' : undefined}>
              {bucket === 'risk' && value === 0 ? t('noRisk') : value > 0 ? `+${value}` : value}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

// ---------------------------------------------------------------------------
// Tips — biggest possible gain first
// ---------------------------------------------------------------------------
const TIPS_SHOWN = 3;

const SEVERITY_ORDER: Record<Suggestion['severity'], number> = {
  critical: 0,
  warning: 1,
  info: 2,
  positive: 3,
};

/** Points the draft can still win on this signal, or win back when it is a penalty. */
export function openPoints(signal: SignalScore | undefined): number {
  if (!signal) return 0;
  return signal.type === 'negative' ? -signal.score : signal.max - signal.score;
}

export function rankTips(suggestions: Suggestion[], signalScores: Record<SignalName, SignalScore>) {
  return suggestions
    .map((tip) => ({ ...tip, gain: openPoints(tip.signal && signalScores[tip.signal]) }))
    .sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] || b.gain - a.gain);
}

function Tips({ suggestions, signalScores }: { suggestions: Suggestion[]; signalScores: Record<SignalName, SignalScore> }) {
  const [expanded, setExpanded] = useState(false);
  const ranked = rankTips(suggestions, signalScores);
  const fixes = ranked.filter((tip) => tip.severity !== 'positive').length;
  const first = ranked.slice(0, Math.min(TIPS_SHOWN, fixes));
  const hidden = ranked.length - first.length;
  const shown = expanded ? ranked : first;

  return (
    <div className="reachos-section reachos-tips">
      {fixes === 0 ? <p className="reachos-good">{t('noIssues')}</p> : <h2>{t('fixFirst')}</h2>}
      {shown.map((tip) => (
        <div key={tip.ruleId} className="reachos-tip">
          <span className="reachos-tip-icon">
            <svg aria-hidden="true" viewBox="0 0 20 20"><path d={tip.signal ? SIGNAL_ICONS[tip.signal] : AI_ICON} /></svg>
          </span>
          <div>
            <strong className={tip.severity === 'positive' ? 'reachos-good' : undefined}>
              {tip.signal ? signalName(tip.signal) : tip.ruleId === 'server-ai-slop' ? t('aiCheck') : tip.title}
            </strong>
            {tip.severity !== 'positive' && tip.gain > 0 && <span className="reachos-muted"> {t('upTo', { n: tip.gain })}</span>}
            <p>{tipText(tip.description)}</p>
          </div>
        </div>
      ))}
      {hidden > 0 && (
        <button className="reachos-link reachos-more" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? t('fewerTips') : t('moreTips', { n: hidden })}
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// AiCheckRow — how AI-written the draft sounds
// ---------------------------------------------------------------------------
function aiVerdict(score: number) {
  if (score <= AI_CHECK_LIMITS.person) return t('ai_person');
  if (score <= AI_CHECK_LIMITS.signs) return t('ai_some');
  return t('ai_like');
}

function AiCheckRow({ analysis, isServerPending, failed }: { analysis: AnalysisResult; isServerPending: boolean; failed: boolean }) {
  const { aiSlopScore, isServerEnhanced } = analysis;
  return (
    <div>
      <div className="reachos-row reachos-line">
        <span>{t('aiCheck')}</span>
        <span className="reachos-muted" title={isServerEnhanced ? t('aiInScore') : undefined}>
          {aiSlopScore != null
            ? `${aiSlopScore}/100, ${aiVerdict(aiSlopScore)}`
            : isServerPending ? t('checking') : t('notYet')}
        </span>
      </div>
      {failed && <p className="reachos-detail" role="status">{t('aiNoAnswer')}</p>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// TrendingLine — shows when tweet aligns with a trending topic
// ---------------------------------------------------------------------------
function TrendingLine({ alignment }: { alignment?: TrendingAlignment | null }) {
  if (!alignment?.isAligned) return null;
  return alignment.matchedTrends.map((trend) => (
    <span key={trend.keyword} className="reachos-good">
      {t('trending', { name: trend.name })} +{alignment.bonusPoints}
    </span>
  ));
}

// ---------------------------------------------------------------------------
// ReachForecastPanel — predictive reach with what-if scenarios
// ---------------------------------------------------------------------------
function ReachForecastPanel({ text, hasMedia, mediaType, isQuoteTweet }: {
  text: string;
  hasMedia: boolean;
  mediaType?: 'image' | 'video' | 'gif' | 'poll';
  isQuoteTweet?: boolean;
}) {
  const [forecast, setForecast] = useState<ReachForecastType | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [accountHealth, setAccountHealth] = useState<AccountHealth | null>(null);

  useEffect(() => {
    let cancelled = false;
    const fresh = (value: unknown): AccountHealth | null => {
      if (!value || typeof value !== 'object') return null;
      const data = value as AccountHealth;
      const fetched = new Date(data.fetchedAt).getTime();
      if (Number.isNaN(fetched)) return null;
      const age = Date.now() - fetched;
      return age >= 0 && age < 3600000 ? data : null;
    };
    const onChanged = (changes: { [key: string]: chrome.storage.StorageChange }, area: string) => {
      if (cancelled || area !== 'local' || !changes.accountHealth) return;
      setAccountHealth(fresh(changes.accountHealth.newValue));
    };
    try {
      chrome.storage.onChanged.addListener(onChanged);
      chrome.storage.local.get(['accountHealth'], (result) => {
        const cached = fresh(result.accountHealth);
        if (cached) {
          if (!cancelled) setAccountHealth(cached);
          return;
        }
        chrome.runtime.sendMessage(
          { type: 'API_REQUEST', endpoint: '/api/account-health', method: 'GET' },
          (response) => {
            if (cancelled || !response?.ok || !response.data?.success || !response.data.data) return;
            chrome.storage.local.set({ accountHealth: response.data.data });
            setAccountHealth(fresh(response.data.data));
          },
        );
      });
    } catch { /* extension context */ }
    return () => {
      cancelled = true;
      try { chrome.storage.onChanged.removeListener(onChanged); } catch { /* extension context */ }
    };
  }, []);

  useEffect(() => {
    const result = computeForecast({
      text,
      accountHealth,
      hasMedia,
      mediaType,
      isQuoteTweet,
    });
    setForecast(result);
    window.dispatchEvent(new CustomEvent('reachos-forecast-update', {
      detail: { predictedReach: result.predictedReach },
    }));
  }, [text, accountHealth, hasMedia, mediaType, isQuoteTweet]);

  if (!forecast) return null;

  const calibrated = forecast.status === 'calibrated' && forecast.predictedReach != null;
  const model = accountHealth?.reachModel;
  // This account's forecast works, but the server or the extension has to catch up.
  const outdated = model?.status === 'calibrated' && model.scoringContract !== SCORING_CONTRACT;
  const pct = (value: number) => `${(value * 100).toFixed(1)}%`;

  return (
    <div>
      <button className="reachos-row reachos-line" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        <span>{t('reachForecast')}</span>
        <span className="reachos-muted">
          {calibrated ? formatNumber(forecast.predictedReach!) : t('notYet')}
          <svg className="reachos-chevron" aria-hidden="true" viewBox="0 0 12 12"><path d="M2 4l4 4 4-4" /></svg>
        </span>
      </button>
      {expanded && !calibrated && <p className="reachos-detail" title={forecast.reason}>{t(outdated ? 'outdatedDetail' : 'uncalibratedDetail')}</p>}
      {expanded && calibrated && (
        <div className="reachos-detail">
          {forecast.reachLow != null && forecast.reachHigh != null && (
            <p>{formatNumber(forecast.reachLow)}–{formatNumber(forecast.reachHigh)} {t('estimatedReach')}</p>
          )}
          {forecast.vsAverage != null && forecast.vsAverage !== 1 && <p>{forecast.vsAverage}x {t('vsYourAvg')}</p>}
          {forecast.engagementRate != null && forecast.engagementLow != null && forecast.engagementHigh != null && (
            <p>{t('engagementRate')} {pct(forecast.engagementRate)} ({pct(forecast.engagementLow)}–{pct(forecast.engagementHigh)})</p>
          )}
          {forecast.scenarios.length > 0 && <strong>{t('whatIf')}</strong>}
          {forecast.scenarios.map((scenario) => <WhatIfRow key={scenario.id} scenario={scenario} />)}
          <p>
            {t('basedOn', { n: forecast.dataPoints })}, {t('holdoutCoverage', { n: Math.round(forecast.confidence * 100) })}
          </p>
        </div>
      )}
    </div>
  );
}

function WhatIfRow({ scenario }: { scenario: WhatIfScenario }) {
  const { alreadyApplied, deltaPercent, predictedReach } = scenario;
  return (
    <div className="reachos-row" title={scenario.description}>
      <span>{scenarioLabel(scenario)}</span>
      <span className={!alreadyApplied && deltaPercent < 0 ? 'reachos-bad' : 'reachos-good'}>
        {alreadyApplied
          ? t('alreadyActive')
          : `${deltaPercent > 0 ? '+' : ''}${deltaPercent}%, ${formatNumber(predictedReach)}`}
      </span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Draft language — the scoring rules only match English words
// ---------------------------------------------------------------------------
const SCORED_LANGUAGES = ['en'];

/**
 * Chrome is never sure about a post of a few words, but its guess is often right.
 * Trust an unsure guess when the text has letters English does not use, or when
 * it is a language the user has set in the browser.
 */
function isUnscored(text: string, { isReliable, languages }: chrome.i18n.LanguageDetectionResult): boolean {
  const guess = languages[0]?.language.split('-')[0];
  if (!guess || guess === 'und' || SCORED_LANGUAGES.includes(guess)) return false;
  return isReliable
    || /(?![a-z])\p{L}/iu.test(text)
    || navigator.languages.some((tag) => tag.split('-')[0] === guess);
}

function useLimitedScore(text: string): boolean {
  const [limited, setLimited] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const words = text.replace(/https?:\/\/\S+|[@#$]\w+/g, ' ').trim();
    try {
      chrome.i18n.detectLanguage(words, (result) => {
        if (!cancelled) setLimited(isUnscored(words, result));
      });
    } catch { /* extension context */ }
    return () => { cancelled = true; };
  }, [text]);
  return limited;
}

// ---------------------------------------------------------------------------
// ScoreOverlay (main export)
// ---------------------------------------------------------------------------
interface ScoreOverlayProps {
  analysis: AnalysisResult | null;
  isServerPending: boolean;
  /** Why the automatic AI check of this draft has no result. */
  checkProblem: 'serverUnavailable' | 'aiNoAnswer' | null;
  currentText?: string;
  hasMedia?: boolean;
  mediaType?: 'image' | 'video' | 'gif' | 'poll';
  isQuoteTweet?: boolean;
  quotedMediaType?: 'image' | 'video' | 'gif' | 'poll';
  hasExternalLink?: boolean;
}

export function ScoreOverlay({ analysis, isServerPending, checkProblem, currentText = '', hasMedia = false, mediaType, isQuoteTweet, quotedMediaType }: ScoreOverlayProps) {
  const [minimized, setMinimized] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const limited = useLimitedScore(currentText);

  // Once there is a score, the hint has done its job.
  useEffect(() => { if (analysis) setShowHint(false); }, [analysis]);

  // Hidden = completely invisible, show via extension popup later
  if (hidden) return null;

  if (!analysis || minimized) {
    return (
      <div id="reachos-container" lang={getLocale()}>
        <button
          className="reachos-ring-btn"
          aria-label={analysis ? t('openPanel', { n: analysis.score }) : t('readyLabel')}
          aria-expanded={analysis ? false : showHint}
          onClick={() => (analysis ? setMinimized(false) : setShowHint(!showHint))}
        >
          <ScoreRing analysis={analysis} />
        </button>
        {!analysis && showHint && (
          <div className="reachos-hint">
            <span>{t('ready')}</span>
            <button className="reachos-link" onClick={() => setHidden(true)}>{t('hide')}</button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div id="reachos-container" lang={getLocale()}>
      <section
        className="reachos-panel"
        aria-label="ReachOS"
        style={{ '--score': analysis.score, '--tier': TIER_COLORS[analysis.tier] } as CSSProperties}
      >
        <div className="reachos-header">
          <strong>ReachOS</strong>
          <span className="reachos-muted">Beta</span>
          <button className="reachos-icon-btn" onClick={() => setMinimized(true)} aria-label={t('minimize')} title={t('minimize')}>
            <svg aria-hidden="true" viewBox="0 0 16 16"><path d="M3 8h10" /></svg>
          </button>
          <button className="reachos-icon-btn" onClick={() => setHidden(true)} aria-label={t('close')} title={t('close')}>
            <svg aria-hidden="true" viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8" /></svg>
          </button>
        </div>

        <ScoreWaves score={analysis.score} />
        <div className="reachos-verdict">
          <strong>{t(`tier_${analysis.tier}`)}</strong>
          {limited && <span className="reachos-warn" title={t('limitedScoreWhy')}>{t('limitedScore')}</span>}
          <TimingIndicator />
          <TrendingLine alignment={analysis.trendingAlignment} />
          {checkProblem === 'serverUnavailable' && <span className="reachos-warn">{t('serverUnavailable')}</span>}
        </div>

        <Buckets signalScores={analysis.signalScores} applicable={analysis.applicableSignals} />
        <Tips suggestions={analysis.suggestions} signalScores={analysis.signalScores} />
        <ReplyCoachBanner />
        {currentText && (
          <div className="reachos-section reachos-tools">
            <AutoOptimizeSection text={currentText} originalScore={analysis.score} hasMedia={hasMedia} mediaType={mediaType} isQuoteTweet={isQuoteTweet} quotedMediaType={quotedMediaType} />
            <SelfReplyGenerator text={currentText} />
          </div>
        )}
        <div className="reachos-section reachos-lines">
          <ReachForecastPanel text={currentText} hasMedia={hasMedia} mediaType={mediaType} isQuoteTweet={isQuoteTweet} />
          <AiCheckRow analysis={analysis} isServerPending={isServerPending} failed={checkProblem === 'aiNoAnswer' && !isServerPending} />
        </div>
      </section>
    </div>
  );
}
