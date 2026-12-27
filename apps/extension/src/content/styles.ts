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
.reachos-warn { color: #ffd400; }
.reachos-gain { color: #1d9bf0; white-space: nowrap; }
.reachos-link {
  color: #1d9bf0;
  font-weight: 700;
}
button.reachos-link {
  min-height: 32px;
}
.reachos-link:hover { text-decoration: underline; }

/* Ring — idle button and minimized score */
.reachos-ring {
  position: relative;
  display: block;
  width: 52px; /* same as X's buttons below it */
  height: 52px;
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
  --field: color-mix(in srgb, var(--tier) 15%, #101316);
  width: 300px;
  max-height: calc(100vh - 160px); /* bottom offset + 12px at the top */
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
  background: var(--field);
  font-size: 15px;
  font-weight: 800;
}
/* Let the waves show behind the header until the panel scrolls */
@supports (animation-timeline: scroll()) {
  .reachos-header {
    background: none;
    animation: reachos-header-fill linear both;
    animation-timeline: scroll();
    animation-range: 0 24px;
  }
}
@keyframes reachos-header-fill {
  to { background: var(--field); }
}
.reachos-header .reachos-muted {
  flex: 1;
  font-size: 13px;
  font-weight: 400;
}
.reachos-header :is(.reachos-muted, .reachos-icon-btn) { color: #d3d9de; }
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

/* Score — reach spreading out from the number */
.reachos-waves {
  position: relative;
  height: 175px;
  margin-top: -45px; /* up to the panel's top edge, behind the header */
  overflow: hidden;
  background: var(--field);
}
.reachos-waves::after {
  /* dims the waves behind the name and buttons */
  content: "";
  position: absolute;
  inset: 0 0 auto;
  height: 50px;
  background: linear-gradient(color-mix(in srgb, var(--field) 80%, transparent) 18px, color-mix(in srgb, var(--field) 70%, transparent) 28px, transparent);
}
.reachos-waves::before {
  /* at 100 the first wave comes back up in the bottom left corner: hide that tip */
  content: "";
  position: absolute;
  z-index: 1;
  inset: auto auto 0 0;
  width: 14px;
  height: 14px;
  background: var(--field);
}
.reachos-waves i {
  /* True circles around the number. Their center sits a little below the middle of the digits:
     centered exactly, the gap above looks larger than the one at the bottom right. */
  --size: calc(140.8px + var(--wave) * 23.6px);
  position: absolute;
  top: calc(50% + 8px);
  left: calc(50% + 0.03em);
  width: var(--size);
  height: var(--size);
  transform: translate(-50%, -50%);
  border: 6.8px solid var(--tier);
  border-radius: 50%;
  /* 16 waves for 100 points; the last lit one is partly lit */
  opacity: clamp(0.13, calc(var(--score) * 0.16 - var(--wave)), 1);
  transition: opacity 0.3s ease;
  animation: reachos-wave 0.2s calc(var(--wave) * 18ms) ease-out backwards;
}
@keyframes reachos-wave {
  from { opacity: 0; }
}
.reachos-waves > span {
  position: absolute;
  left: 14px;
  bottom: 6px;
  font-size: 66px;
  line-height: 66px;
  font-weight: 800;
  letter-spacing: -0.055em;
}
.reachos-waves > .reachos-long { font-size: 54px; }
.reachos-final { visibility: hidden; }
.reachos-waves b {
  position: absolute;
  inset: 0 auto auto 0;
}
.reachos-verdict {
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding: 12px 16px 0;
}
.reachos-verdict strong {
  font-size: 17px;
  line-height: 22px;
}

/* Points per signal group */
.reachos-buckets {
  display: flex;
  justify-content: space-between;
  margin: 0;
  padding: 14px 16px 15px;
}
.reachos-buckets div {
  display: flex;
  flex-direction: column-reverse;
}
.reachos-buckets dd {
  margin: 0;
  font-size: 17px;
  line-height: 22px;
  font-weight: 700;
}

/* Tips — a thread, the way X shows replies */
.reachos-tips {
  gap: 0;
  padding: 15px 16px 6px;
}
.reachos-tips h2 { margin-bottom: 12px; }
.reachos-tips > .reachos-good { padding-bottom: 8px; }
.reachos-tip {
  display: grid;
  grid-template-columns: 36px 1fr;
  gap: 12px;
}
.reachos-tip > div { padding-bottom: 13px; }
.reachos-tip strong {
  font-size: 15px;
  line-height: 20px;
}
.reachos-tip p { color: #c9d0d6; white-space: pre-line; }
.reachos-tip-icon {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.reachos-tip-icon svg {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  padding: 9px;
  border-radius: 50%;
  background: #2a2e33;
  stroke-width: 1.8;
}
.reachos-tip-icon::after {
  content: "";
  flex: 1;
  width: 2px;
  margin: 4px 0;
  background: #3a3f44;
}
.reachos-tip:last-child .reachos-tip-icon::after { display: none; }
button.reachos-more {
  position: relative;
  padding-inline-start: 48px;
  font-size: 15px;
  font-weight: 400;
}
.reachos-more::before {
  content: "";
  position: absolute;
  inset: 5px auto 5px 17px;
  width: 2px;
  background: radial-gradient(circle, #6b737b 1px, transparent 1.2px) 0 0 / 2px 7px;
}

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
/* A very short draft has no first reply yet: let the one button fill the row. */
.reachos-tools:not(:has(> .reachos-btn ~ .reachos-btn)) > .reachos-btn { grid-column: 1 / -1; }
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
  min-height: 34px;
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

/* Laptop windows: keep the whole panel in view */
@media (max-height: 880px) {
  .reachos-waves { height: 117px; }
  .reachos-waves > span {
    font-size: 52px;
    line-height: 54px;
  }
  .reachos-verdict { padding-top: 9px; }
  .reachos-buckets { padding-block: 8px 10px; }
  .reachos-tips { padding-top: 11px; }
  .reachos-tips h2 { margin-bottom: 8px; }
  .reachos-tip > div { padding-bottom: 6px; }
  .reachos-tools { padding-block: 9px; }
  .reachos-lines { padding-block: 0; }
  .reachos-line { min-height: 32px; }
}

@media (prefers-reduced-motion: reduce) {
  :not(.reachos-header), ::after {
    animation: none !important;
    transition: none !important;
  }
}
`;
