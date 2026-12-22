/**
 * Shadow DOM styles for the ReachOS score overlay panel.
 * Dark theme matching X.com's design language.
 *
 * Text is 13px or larger and at least 4.5:1 on the panel (#16181c).
 */
export const OVERLAY_STYLES = `
:host {
  all: initial;
  pointer-events: none !important;
}
* {
  box-sizing: border-box;
}

/* Container — must not block page interactions */
#reachos-container {
  position: fixed;
  bottom: 148px; /* clears X's Grok and Chat buttons: 20 + 52 + 12 + 52, plus a 12px gap */
  right: 20px;
  z-index: 999999;
  display: flex;
  flex-direction: row-reverse; /* the ring comes first for the keyboard, the hint opens to its left */
  align-items: flex-end;
  gap: 12px;
  color: #e7e9ea;
  font: 13px/18px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  pointer-events: none;
}
#reachos-container > * {
  pointer-events: auto;
  animation: reachos-open 0.16s ease-out;
  transform-origin: bottom right;
}
@keyframes reachos-open {
  from { opacity: 0; transform: scale(0.96); }
}

/* Shared */
p, h2 {
  margin: 0;
}
h2 {
  font-size: 15px;
  line-height: 20px;
}
button {
  font: inherit;
  color: inherit;
  text-align: start;
  background: none;
  border: 0;
  padding: 0;
  cursor: pointer;
}
button:focus-visible {
  outline: 2px solid #1d9bf0;
  outline-offset: 2px;
}
svg {
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.reachos-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.reachos-muted { color: #8b98a5; }
.reachos-good { color: #00ba7c; }
.reachos-bad { color: #ff7a85; }
.reachos-warn, .reachos-note { color: #ffd400; }
.reachos-gain { color: #1d9bf0; white-space: nowrap; }
.reachos-link {
  color: #1d9bf0;
  font-weight: 700;
}
button.reachos-link {
  min-height: 32px;
}
.reachos-link:hover { text-decoration: underline; }

/* Ring — idle button, minimized score and the score in the panel */
.reachos-ring {
  position: relative;
  display: block;
  width: 56px;
  height: 56px;
}
.reachos-ring svg {
  display: block;
  width: 100%;
  height: 100%;
  stroke-linecap: butt;
}
.reachos-ring-fill {
  transition: stroke-dasharray 0.3s ease, stroke 0.3s ease;
}
.reachos-ring-number {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-size: 19px;
  font-weight: 800;
}
.reachos-ring-btn {
  flex-shrink: 0;
  border-radius: 50%;
  background: #16181c;
  box-shadow: 0 4px 12px rgba(0,0,0,0.3);
}
.reachos-ring-btn:hover { background: #1f2227; }
.reachos-ring-btn .reachos-ring {
  width: 52px; /* same as X's buttons below it */
  height: 52px;
}
.reachos-hint {
  width: 230px;
  padding: 12px 14px 4px;
  background: #16181c;
  border: 1px solid #2f3336;
  border-radius: 16px;
}
.reachos-hint > * { display: block; }

/* Panel */
.reachos-panel {
  width: 300px;
  max-height: calc(100vh - 168px); /* bottom offset + 20px at the top */
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #536471 transparent;
  background: #16181c;
  border: 1px solid #2f3336;
  border-radius: 16px;
  box-shadow: 0 8px 24px rgba(0,0,0,0.4);
}
.reachos-section {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 16px;
  border-top: 1px solid #2f3336;
}
.reachos-section > :not(button) { width: 100%; }

/* Header — stays visible while the panel scrolls, so Close is always reachable */
.reachos-header {
  position: sticky;
  top: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 6px;
  height: 45px;
  padding: 0 6px 0 16px;
  background: #16181c;
  border-bottom: 1px solid #2f3336;
  font-size: 14px;
}
.reachos-header .reachos-muted {
  flex: 1;
  font-size: 13px;
}
.reachos-icon-btn {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  color: #8b98a5;
}
.reachos-icon-btn:hover {
  background: rgba(231,233,234,0.1);
  color: #e7e9ea;
}
.reachos-icon-btn svg {
  width: 16px;
  height: 16px;
  stroke-width: 1.8;
}

/* Score */
.reachos-score {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px;
}
.reachos-score > :first-child { flex-shrink: 0; }
.reachos-score > div {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.reachos-score strong {
  font-size: 15px;
  line-height: 20px;
}
.reachos-note { margin: -4px 16px 14px; }

/* Meters */
.reachos-meters {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px 20px;
  padding: 0 16px 16px;
}
.reachos-bar {
  height: 4px;
  margin-top: 5px;
  background: #2f3336;
  border-radius: 2px;
  overflow: hidden;
}
.reachos-bar > div {
  height: 100%;
  background: #1d9bf0;
  transition: width 0.3s ease;
}
.reachos-bar.loss > div { background: #f4212e; }

/* Tips */
.reachos-tips { padding-bottom: 6px; }
.reachos-tips p { color: #c4cbd1; }
.reachos-tips p.reachos-good { color: #00ba7c; padding-bottom: 8px; }

/* AI tools — two buttons side by side, results below both */
.reachos-tools {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.reachos-btn {
  min-height: 36px;
  padding: 0 8px;
  border: 1px solid #536471;
  border-radius: 18px;
  font-weight: 700;
  text-align: center;
}
.reachos-btn:hover { background: rgba(231,233,234,0.1); }
.reachos-btn.primary {
  background: #eff3f4;
  border-color: #eff3f4;
  color: #0f1419;
}
.reachos-btn.primary:hover { background: #d7dbdc; }
.reachos-btn:disabled {
  opacity: 0.5;
  cursor: default;
}
.reachos-tool-result {
  grid-column: 1 / -1;
  order: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
p.reachos-tool-result { gap: 0; }
.reachos-copy-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #2f3336;
  border-radius: 12px;
}
.reachos-copy-card:hover { background: rgba(231,233,234,0.05); }

/* Forecast and AI check */
.reachos-lines {
  gap: 0;
  padding-block: 4px;
}
.reachos-line {
  width: 100%;
  min-height: 36px;
}
.reachos-chevron {
  width: 12px;
  height: 12px;
  margin-inline-start: 6px;
  stroke-width: 1.8;
  vertical-align: -1px;
}
[aria-expanded="true"] .reachos-chevron { transform: rotate(180deg); }
.reachos-detail {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-bottom: 10px;
  color: #8b98a5;
}
.reachos-detail strong { color: #e7e9ea; }

@media (prefers-reduced-motion: reduce) {
  * {
    animation: none !important;
    transition: none !important;
  }
}
`;
