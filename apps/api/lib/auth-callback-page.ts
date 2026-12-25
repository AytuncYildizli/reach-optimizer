import type { AuthCallbackResponse } from '@reach/shared-types';
import { jsonForScript } from './script-json';

const BODY_STYLE =
  'background:#000;color:#e7e9ea;font-family:system-ui;display:flex;align-items:center;justify-content:center;height:100vh;margin:0';

/**
 * The page a browser lands on after X authorizes the app. The payload carries
 * the user's token, so the page hands it only to an opener on its own origin.
 */
export function loginSuccessPage(result: AuthCallbackResponse): string {
  return `<!DOCTYPE html>
<html><head><title>ReachOS — Login Success</title></head>
<body style="${BODY_STYLE}">
<div style="text-align:center">
  <h1 style="color:#00ba7c">Login Successful!</h1>
  <p>You can close this tab and return to the extension.</p>
  <script>
    const result = ${jsonForScript(result)};
    try {
      window.opener?.postMessage({ type: 'REACHOS_AUTH', ...result }, window.location.origin);
    } catch(e) {}
    // Also try chrome.runtime.sendMessage for direct extension communication
    try {
      if (chrome?.runtime?.sendMessage) {
        chrome.runtime.sendMessage({ type: 'AUTH_CALLBACK', ...result });
      }
    } catch(e) {}
    // Store token for extension to pick up
    try {
      localStorage.setItem('reachos_auth', JSON.stringify(result));
    } catch(e) {}
    setTimeout(() => window.close(), 3000);
  </script>
</div>
</body></html>`;
}

/** Shown when X authorized the app but the server could not finish the sign-in. */
export function loginFailedPage(): string {
  return `<!DOCTYPE html>
<html><head><title>ReachOS — Login Failed</title></head>
<body style="${BODY_STYLE}">
<div style="text-align:center">
  <h1 style="color:#f4212e">Login Failed</h1>
  <p>The sign-in did not complete. Close this tab and try again.</p>
</div>
</body></html>`;
}
