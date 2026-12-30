# Chrome Web Store — Listing Copy

Source of truth for the **detailed description** field in the Chrome Web Store dev console listing for ReachOS. Keep in sync with reality whenever a release ships.

CWS limits: 132 char manifest description (set in `apps/extension/manifest.json`); detailed listing description up to ~16,000 chars (set in dashboard, pasted from this file).

---

## Detailed description (paste into CWS dashboard)

For v5.0.0.

ReachOS - Know your reach before you post.

ReachOS is an open-source Chrome extension that scores your X posts in real time with 25 signal predictors and shows you how to improve them. No account or sign-in is needed. Scoring and learning run on your device.

--- NEW IN v5.0 ---

Learn on your device: Import your X Analytics CSV or add posts by hand under My Posts. ReachOS learns from them in your browser.

Seven languages: The panel is available in English, Spanish, Indonesian, Japanese, Brazilian Portuguese, Turkish and Simplified Chinese.

Your voice: Optional AI rewrites keep your language, tone and wording habits.

--- CORE FEATURES ---

Score Overlay: A live 0-100 Reach Score appears on X as you type. Bars for Engagement, Curiosity, Reading and Risk show where the score comes from.

Self-Learning: Import the CSV from X Analytics (Content tab, usually requires X Premium), use your own sheet, or add posts by hand. With 5 or more posts, ReachOS learns which signals help your posts.

Reach Forecast: ReachOS fits a model on your older posts and tests it on your newer ones. It shows an impression range only when that model beats your usual reach. Until then the forecast says "Not yet" and you can use the score checklist.

What-If Scenarios: When a forecast is available, see how adding an image or video, or posting at another hour, changes your predicted range.

X-Ray Mode: Scores tweets on your timeline as you scroll, with color-coded badges.

Engagement Bait Check: Flags phrases that ask outright for replies, reposts or clicks.

Ad Disclosure Detection: Flags undisclosed promo language and referral links before you post.

Daily Post Frequency: Warns when you have posted several times in one day.

Posting Time Optimizer: Shows whether now is a good time to post.

Optional AI (Bring Your Own Key): Add your own Anthropic API key in Settings to rewrite posts, check for AI-sounding language and generate a first reply. These requests go directly from your browser to Anthropic. Scoring works without a key.

--- HOW IT WORKS ---

1. Install ReachOS and open X.com
2. Start composing a post - the score appears instantly
3. Fix what the checklist flags, such as engagement bait
4. Optionally import your posts under My Posts so ReachOS can learn from them
5. Browse your timeline with X-Ray Mode to see what works

--- BACKED BY THE SOURCE ---

22 of the 25 signals follow xAI's open-sourced X algorithm (github.com/xai-org/x-algorithm). The other three check topic consistency, ad disclosure and posting frequency. Scoring gives an estimate; ReachOS is not affiliated with X.

Open source: github.com/AytuncYildizli/reach-optimizer
Privacy policy: https://reach-optimizer.vercel.app/privacy

---

## Short description (manifest.json, ≤132 chars)

Score and improve your X posts as you type. Scoring and learning run on your device; optional AI uses your own key.

(Currently 115 chars.)
