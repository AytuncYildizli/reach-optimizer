import { askLocal, getLocalProgram } from "../local-ai";
import { CLAUDE_REQUEST, claudeText } from "@reach/shared-types";

const DEFAULT_API_BASE = "https://reach-optimizer.vercel.app";

// Without a limit the panel waits until Chrome stops this worker. The server's own limit is 60 seconds.
const ANSWER_TIMEOUT_MS = 70_000;

type MessageType =
  | "GET_AUTH_TOKEN" | "SET_AUTH_TOKEN"
  | "API_REQUEST" | "UPDATE_BADGE"
  | "GET_SETTINGS" | "SET_SETTINGS"
  | "DIRECT_ANTHROPIC";

/** Read the user-configured API URL, falling back to default */
async function getApiBase(): Promise<string> {
  const result = await chrome.storage.local.get("apiBase");
  return (result.apiBase as string) || DEFAULT_API_BASE;
}

/** Read the user's own Anthropic API key (true BYOK) */
async function getAnthropicKey(): Promise<string | null> {
  const result = await chrome.storage.local.get("anthropicKey");
  return (result.anthropicKey as string) || null;
}

interface Message {
  type: MessageType;
  token?: string;
  endpoint?: string;
  method?: string;
  body?: unknown;
  // DIRECT_ANTHROPIC fields
  systemPrompt?: string;
  userPrompt?: string;
  /** Override the stored Anthropic key (used by Settings "Test Key" so users
   * can validate a newly-typed key before saving it). */
  apiKeyOverride?: string;
}

chrome.runtime.onInstalled.addListener(() => {
  console.log("[ReachOS] Extension installed");
});

chrome.runtime.onMessage.addListener(
  (message: Message, _sender, sendResponse) => {
    switch (message.type) {
      case "GET_AUTH_TOKEN":
        chrome.storage.local.get("authToken", (result) => {
          sendResponse({ token: result.authToken ?? null });
        });
        return true; // async response

      case "SET_AUTH_TOKEN":
        chrome.storage.local.set({ authToken: message.token }, () => {
          sendResponse({ success: true });
        });
        return true;

      case "API_REQUEST":
        handleApiRequest(
          message.endpoint ?? "/",
          message.method ?? "GET",
          message.body
        ).then(sendResponse);
        return true;

      case "UPDATE_BADGE": {
        const score = (message as { type: string; score: number | null }).score;
        // Without a draft there is no number to show.
        if (score === null) {
          chrome.action.setBadgeText({ text: "" });
          sendResponse({ success: true });
          return true;
        }
        const color =
          score >= 86
            ? "#1d9bf0"
            : score >= 71
              ? "#00ba7c"
              : score >= 51
                ? "#00ba7c"
                : score >= 31
                  ? "#ffd400"
                  : "#f4212e";

        chrome.action.setBadgeText({ text: String(score) });
        chrome.action.setBadgeBackgroundColor({ color });
        sendResponse({ success: true });
        return true;
      }

      case "GET_SETTINGS":
        chrome.storage.local.get(["apiBase", "anthropicKey"], (result) => {
          sendResponse({
            apiBase: result.apiBase || DEFAULT_API_BASE,
            anthropicKey: result.anthropicKey || "",
          });
        });
        return true;

      case "SET_SETTINGS": {
        const settings = message as { type: string; apiBase?: string; anthropicKey?: string };
        const toStore: Record<string, string> = {};
        if (settings.apiBase !== undefined) toStore.apiBase = settings.apiBase || "";
        if (settings.anthropicKey !== undefined) toStore.anthropicKey = settings.anthropicKey || "";
        chrome.storage.local.set(toStore, () => {
          sendResponse({ success: true });
        });
        return true;
      }

      case "DIRECT_ANTHROPIC":
        handleDirectAnthropic(message).then(sendResponse);
        return true;

      default:
        sendResponse({ error: "Unknown message type" });
    }
  }
);

/**
 * Answer with the AI the user chose in Settings: Claude Code or Codex on this
 * computer, or the Anthropic API with their own key (true BYOK).
 * No server needed — runs entirely in the extension.
 */
async function handleDirectAnthropic(message: Message): Promise<unknown> {
  const program = message.apiKeyOverride ? null : await getLocalProgram();
  if (program) {
    const answer = await askLocal(program, message.systemPrompt ?? "", message.userPrompt ?? "");
    // `local` tells the panel not to fall back to the server.
    return answer.ok ? { ok: true, local: true, data: { text: answer.text } } : { ok: false, local: true, localError: answer.error };
  }

  // Prefer the explicit override (Settings "Test Key" passes the typed key
  // here so users can validate before saving). Fall back to stored key.
  const apiKey = message.apiKeyOverride?.trim() || (await getAnthropicKey());
  if (!apiKey) {
    return { ok: false, noKey: true, error: "No Anthropic API key configured. Add your key in Settings." };
  }

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        // Required when calling from a browser-direct context (the extension
        // service worker's chrome-extension:// origin counts as one).
        // Without this opt-in, Anthropic rejects the CORS preflight.
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify({
        ...CLAUDE_REQUEST,
        system: message.systemPrompt || "",
        messages: [{ role: "user", content: message.userPrompt || "" }],
      }),
      signal: AbortSignal.timeout(ANSWER_TIMEOUT_MS),
    });

    if (!response.ok) {
      const errBody = await response.text();
      return { ok: false, error: `Anthropic API ${response.status}: ${errBody.slice(0, 200)}` };
    }

    const data = await response.json();
    const text = claudeText(data);
    return text ? { ok: true, data: { text } } : { ok: false, error: `Claude gave no answer (${data.stop_reason})` };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Unknown error" };
  }
}

/** The session token, or nothing when there is none or it has run out. */
async function sessionToken(): Promise<string | undefined> {
  const { authToken } = await chrome.storage.local.get("authToken");
  if (typeof authToken !== "string" || !authToken) return undefined;
  if (!hasExpired(authToken)) return authToken;
  await forgetSession(authToken);
  return undefined;
}

/** Whether a token says it has run out. One that cannot be read is left for the server to judge. */
function hasExpired(token: string): boolean {
  try {
    const payload = token.split(".")[1]!.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload)).exp * 1000 <= Date.now();
  } catch {
    return false;
  }
}

/** Signs out, unless a new session was started in the meantime. */
async function forgetSession(token: string): Promise<void> {
  const { authToken } = await chrome.storage.local.get("authToken");
  if (authToken === token) await chrome.storage.local.remove(["authToken", "userInfo"]);
}

async function handleApiRequest(
  endpoint: string,
  method: string,
  body?: unknown
): Promise<unknown> {
  try {
    const token = await sessionToken();

    // The privacy policy says the server receives nothing at all from users who
    // are not signed in, so answer as the server would, without asking it.
    if (!token) {
      return {
        ok: false,
        status: 401,
        data: { success: false, error: "Not signed in", code: "UNAUTHORIZED" },
      };
    }

    const response = await fetch(`${await getApiBase()}${endpoint}`, {
      method,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(ANSWER_TIMEOUT_MS),
    });
    if (response.status === 401) await forgetSession(token);

    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

// Marks this file as a module, so its test can import it.
export {};
