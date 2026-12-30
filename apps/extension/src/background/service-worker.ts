import { askLocal, getLocalProgram } from "../local-ai";
import { CLAUDE_REQUEST, claudeText } from "@reach/shared-types";
import { refreshLearned } from "../learning/learner";

// Without a limit the panel waits until Chrome stops this worker.
const ANSWER_TIMEOUT_MS = 70_000;

// Left over from versions that had sign-in.
const OLD_KEYS = ["authToken", "userInfo", "apiBase", "accountHealth", "learnedWeights"];

type MessageType =
  | "UPDATE_BADGE"
  | "GET_SETTINGS" | "SET_SETTINGS"
  | "DIRECT_ANTHROPIC";

/** Read the user's own Anthropic API key (true BYOK) */
async function getAnthropicKey(): Promise<string | null> {
  const result = await chrome.storage.local.get("anthropicKey");
  return (result.anthropicKey as string) || null;
}

interface Message {
  type: MessageType;
  // DIRECT_ANTHROPIC fields
  systemPrompt?: string;
  userPrompt?: string;
  /** Override the stored Anthropic key (used by Settings "Test Key" so users
   * can validate a newly-typed key before saving it). */
  apiKeyOverride?: string;
}

chrome.runtime.onInstalled.addListener(() => {
  console.log("[ReachOS] Extension installed");
  void chrome.storage.local.remove(OLD_KEYS);
  void refreshLearned();
});

chrome.runtime.onMessage.addListener(
  (message: Message, _sender, sendResponse) => {
    switch (message.type) {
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
        chrome.storage.local.get(["anthropicKey"], (result) => {
          sendResponse({
            anthropicKey: result.anthropicKey || "",
          });
        });
        return true;

      case "SET_SETTINGS": {
        const settings = message as { type: string; anthropicKey?: string };
        const toStore: Record<string, string> = {};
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

// Marks this file as a module, so its test can import it.
export {};
