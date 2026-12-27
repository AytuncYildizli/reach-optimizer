/**
 * ComposerDetector — watches X.com's DOM for the tweet composer and
 * forwards text changes to a callback with a 300 ms debounce.
 *
 * Also watches the composer's parent container for media additions
 * (images, videos, GIFs) which don't trigger text change events.
 */

const COMPOSER_SELECTORS = [
  '[data-composer] textarea',
  'div[data-testid="tweetTextarea_0"]',
  'div[data-testid="tweetTextarea_0_label"] div[role="textbox"]',
].join(', ');

const DIALOG = '[role="dialog"], dialog';

// X hides body siblings of its modal. Leave those attributes on the slot
// and move the same shadow host so React keeps the user's panel state.
// The modal has `contain: layout paint`, which would position and clip the panel
// inside it. As a popover the host renders in the top layer, against the window.
export function placeOverlay(host: HTMLElement, slot: HTMLElement, editor: HTMLElement | null): void {
  const parent = editor?.closest(DIALOG) ?? slot;
  if (host.parentElement !== parent) parent.appendChild(host);
  if (!('showPopover' in host)) return; // before Chrome 114
  host.popover ??= 'manual';
  // Moving the host closes its popover.
  if (!host.matches(':popover-open')) host.showPopover();
}

export function composerScope(editor: HTMLElement): HTMLElement {
  const scope = editor.closest<HTMLElement>('[data-composer], form, [role="dialog"], dialog');
  if (scope) return scope;

  // Legacy inline editors may have a sibling toolbar but no form.
  for (let el = editor.parentElement; el && el !== document.body; el = el.parentElement) {
    if (el.matches('main, [data-testid="primaryColumn"]')) break;
    if (el.querySelector('[data-testid="tweetButtonInline"], [data-testid="toolBar"]')) return el;
  }
  return editor;
}

/** What an editor writes: a post of its own, an answer to one, or a later post of a thread. */
export type DraftKind = 'post' | 'reply' | 'thread';

export function draftKind(editor: HTMLElement): DraftKind {
  // X gives every post of a thread its own text box in one composer. The older editor reads only the first.
  if (editor instanceof HTMLTextAreaElement && composerScope(editor).querySelector('textarea') !== editor) return 'thread';
  const dialog = editor.closest(DIALOG);
  if (!dialog) return /^\/\w+\/status\/\d/.test(location.pathname) ? 'reply' : 'post';
  // In a dialog, the post that gets the answer is above the text box. A quoted one is below it.
  const answers = Array.from(dialog.querySelectorAll('article')).some(
    post => !!(post.compareDocumentPosition(editor) & Node.DOCUMENT_POSITION_FOLLOWING),
  );
  return answers ? 'reply' : 'post';
}

function findComposer(current: HTMLElement | null): HTMLElement | null {
  const editors = Array.from(document.querySelectorAll<HTMLElement>(COMPOSER_SELECTORS))
    .filter(el => {
      if (el.closest('[inert], [hidden], [aria-hidden="true"]')) return false;
      // A nested dialog (e.g. an image description) is not a post editor.
      if (el instanceof HTMLTextAreaElement && el.closest(DIALOG) !== el.closest('[data-composer]')?.closest(DIALOG)) {
        return false;
      }
      return el.getClientRects().length > 0;
    });
  // The home editor stays in the DOM behind the compose dialog.
  const dialogs = editors.filter(el => el.closest(DIALOG));
  const candidates = dialogs.length ? dialogs : editors;
  return candidates.find(el => el.contains(document.activeElement))
    ?? candidates.find(el => el === current)
    ?? candidates[0] ?? null;
}

// Native textareas update value, while Draft.js renders line breaks in the DOM.
function readText(editor: HTMLElement): string {
  return (editor instanceof HTMLTextAreaElement ? editor.value : editor.innerText).trim();
}

/** `finalText` comes with an empty `text`: what the editor held when it was cleared or closed. */
type OnTextChange = (composer: HTMLElement | null, text: string, finalText?: string) => void;

export class ComposerDetector {
  private onTextChange: OnTextChange;
  private bodyObserver: MutationObserver | null = null;
  private composerObserver: MutationObserver | null = null;
  private mediaObserver: MutationObserver | null = null;
  private currentComposer: HTMLElement | null = null;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  /** What the current composer holds, also before the callback has heard of it. */
  private live = '';

  constructor(onTextChange: OnTextChange) {
    this.onTextChange = onTextChange;
  }

  start(): void {
    this.detectComposer();
    document.addEventListener('focusin', this.detectComposer);
    this.bodyObserver = new MutationObserver(this.detectComposer);
    this.bodyObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributeFilter: ['inert', 'hidden', 'aria-hidden', 'data-composer'],
    });
  }

  stop(): void {
    this.bodyObserver?.disconnect();
    this.bodyObserver = null;
    document.removeEventListener('focusin', this.detectComposer);
    this.detachComposer();
  }

  private detachComposer(): void {
    this.currentComposer?.removeEventListener('input', this.handleTextChange);
    this.composerObserver?.disconnect();
    this.mediaObserver?.disconnect();
    this.currentComposer = null;
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
  }

  private detectComposer = (): void => {
    const composer = findComposer(this.currentComposer);
    if (composer === this.currentComposer) {
      // A script can empty a native text box without any event. The page changes
      // when a post is sent, so look again then.
      if (composer instanceof HTMLTextAreaElement && this.live && !composer.value) this.handleTextChange();
      return;
    }

    // Clear any pending analysis of the previous draft before the next debounce.
    const previous = this.currentComposer;
    if (previous) {
      // A dialog only covers the text box behind it. That draft is still there.
      const dialog = composer?.closest(DIALOG);
      if (dialog && !dialog.contains(previous) && previous.isConnected && readText(previous)) this.live = '';
      this.detachComposer();
      this.reportCleared(composer);
    }
    this.currentComposer = composer;
    if (!composer) return;

    this.composerObserver = new MutationObserver(this.handleTextChange);
    this.composerObserver.observe(composer, {
      characterData: true,
      childList: true,
      subtree: true,
    });

    const container = composerScope(composer);
    if (container !== composer) {
      const media = 'img, video, [data-testid="attachments"], [data-testid="tweetPhoto"]';
      this.mediaObserver = new MutationObserver(mutations => {
        for (const mutation of mutations) {
          for (const node of [...mutation.addedNodes, ...mutation.removedNodes]) {
            if (node instanceof Element && (node.matches(media) || node.querySelector(media))) {
              this.handleTextChange();
              return;
            }
          }
        }
      });
      this.mediaObserver.observe(container, { childList: true, subtree: true });
    }

    composer.addEventListener('input', this.handleTextChange);
    this.handleTextChange();
  };

  private handleTextChange = (): void => {
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.debounceTimer = null;
    const editor = this.currentComposer;
    if (!editor?.isConnected) return;
    const text = readText(editor);
    // Do not wait here: a post was sent, and the next draft can start at once.
    if (!text && this.live) {
      this.reportCleared(editor);
      return;
    }
    this.live = text;
    this.debounceTimer = setTimeout(() => {
      this.debounceTimer = null;
      if (editor.isConnected) this.onTextChange(editor, readText(editor));
    }, 300);
  };

  private reportCleared(composer: HTMLElement | null): void {
    const finalText = this.live;
    this.live = '';
    this.onTextChange(composer, '', finalText);
  }
}
