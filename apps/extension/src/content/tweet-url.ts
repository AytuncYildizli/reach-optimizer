const STATUS_PATH = /\/status\/\d+/;

/**
 * The address to record with a post sent from this page. The new post has no
 * URL yet when Post is clicked, so the page it was written on is recorded.
 *
 * On a status page that address names the post being replied to, and the
 * server reads the status id out of the URL it is given. Recording it would
 * file the reply under the parent post's id and collect the parent's metrics,
 * so a status address is cut back to the site root.
 *
 * The query string and fragment are dropped: they can hold the draft itself
 * (`/intent/post?text=...`), which is already sent as the post's content.
 */
export function trackingUrl(href: string): string {
  const url = new URL(href);
  return STATUS_PATH.test(url.pathname) ? `${url.origin}/` : `${url.origin}${url.pathname}`;
}
