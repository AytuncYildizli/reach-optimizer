# Chrome Web Store — Listing Copy

Source of truth for the **detailed description** field in the Chrome Web Store dev console listing for ReachOS. Keep in sync with reality whenever a release ships.

CWS limits: 132 char manifest description (set in `apps/extension/manifest.json`); detailed listing description up to ~16,000 chars (set in dashboard, pasted from this file).

---

## Detailed description (paste into CWS dashboard)

_Saved in the dashboard with the v4.3.0 package and submitted for review on 2026-12-15._

ReachOS - Know your reach before you post.

Open-source Chrome extension that scores your tweets in real time against 25 signal predictors aligned to xAI's open-sourced X algorithm and shows you exactly how to improve them. BYOK (Bring Your Own Keys), fully self-hostable.

--- NEW IN v4.3: ENGAGEMENT BAIT & THE DECEMBER WEIGHTS ---

Engagement Bait Check: X now labels posts that ask for engagement outright and stops counting those predictions. "Comment below" or "reply YES and I'll send it" means predicted replies and clicks no longer count. "RT if" or "send this to a friend" means predicted shares no longer count. "Click here" or "link in bio" means predicted clicks no longer count. ReachOS zeroes the same signals and tells you which phrase did it.

Updated to X's December weights: quotes are worth more (5 to 7), "not interested" costs more (-52 to -62), and time spent reading counts a bit more.

Works on X's new layout: the score panel and X-Ray badges are back on the redesigned composer, the compose dialog and timeline posts.

Honest forecast: a reach number appears only when a model fit on your own posts beats your usual reach. Otherwise it says "Uncalibrated".

Turkish interface: proper Turkish characters throughout.

--- CORE FEATURES ---

Score Overlay: A live 0-100 Reach Score appears on X.com as you type. Bucket bars (Engagement, Curiosity, Dwell, Risk) update in real time.

Reach Forecast (signed in): ReachOS fits a model on your older posts and tests it on your newer ones. It shows an impression range only when that model beats your usual reach. Otherwise it says "Uncalibrated" and the score checklist is your guide.

What-If Scenarios: When your forecast is calibrated, see how adding an image or video, or posting at a better hour, moves your predicted range. The numbers come from your own posts, not a fixed table.

X-Ray Mode: Scores every tweet on your timeline as you scroll. Color-coded pills (red to purple) show reach potential at a glance. See what works and what doesn't.

AI Auto-Optimize: One click runs 5 rounds of iterative AI rewriting to find the highest-reach version of your tweet. Powered by Claude (your own key, or sign in to use the hosted server).

AI Slop Detection: Flags AI-sounding language patterns (heuristic + LLM verification). Robotic content gets scrolled past.

Ad Disclosure Detection: Flags undisclosed promo language and referral links before you post. Disclose with #ad or (sponsored) and the penalty disappears.

Daily Post-Frequency Decay: Warns when each additional post that day earns less distribution than the last.

Reply Coach (signed in): Notifies you about unanswered replies on your tweets. Replies are one of the heaviest positive signals in X's ranking.

Self-Reply Strategy: Generate a conversation-starting self-reply.

Trending Alignment: Detects when your tweet matches currently trending topics.

Posting Time Optimizer: Shows optimal posting windows based on UTC peak engagement data.

Self-Learning (signed in): Tracks your predictions vs actual performance, calibrates the forecast, and learns which signals lift your tweets. Your Reach Score then applies those learned weights.

BYOK (Bring Your Own Keys): Deploy your own API server or use the hosted instance. Configure in Settings. Fully open-source on GitHub.

--- HOW IT WORKS ---

1. Install ReachOS and open X.com
2. Start composing a tweet - the score appears instantly
3. Fix what the checklist flags, such as engagement bait
4. Sign in so ReachOS can learn from your posts and calibrate your forecast
5. Browse your timeline with X-Ray Mode to learn what works

--- BACKED BY THE SOURCE ---

25 signal predictors, 137 tests. Every signal maps to a prediction head in xAI's open-sourced X algorithm (github.com/xai-org/x-algorithm), and point budgets follow the default weights X publishes in that repo.

From X's published weights (December 2026): a reply is worth about 7x a like, a quote about 10x, a DM share about 7x. Copy-link shares carry the highest per-action weight. "Not interested", mute and block are heavy penalties, and a report is the heaviest at -234. Links are not penalized: clicks and time spent after the click are positive signals.

Open source: github.com/AytuncYildizli/reach-optimizer

---

## Short description (manifest.json, ≤132 chars)

Real-time Reach Score for tweets. Aligned to xai-org/x-algorithm. 25 signal predictors, time-spent scoring, BYOK AI.

(Currently 117 chars — leaves 15 chars of headroom for future tweaks.)
