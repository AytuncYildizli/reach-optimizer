// ReachOS local AI helper.
//
// Chrome starts this program when the ReachOS extension asks for a rewrite or a
// first reply. It passes the text to the Claude Code or Codex program that is
// already installed here and returns the answer. The program uses the person's
// own sign-in. This helper never reads, stores or sends a sign-in.
//
// The text comes from a web page, so the AI gets no tools and no access to files.
import { spawn } from 'node:child_process';
import { accessSync, constants, existsSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { homedir, tmpdir, userInfo } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const MAX_REQUEST_BYTES = 64 * 1024;
const MAX_OUTPUT_CHARS = 1024 * 1024;
const MAX_ANSWER_CHARS = 20_000;
const DEADLINE_MS = 60_000;

// Codex has no switch for "no tools", so there are two walls. The permission
// profile makes the system refuse access to personal files and the network, and
// every tool is switched off. Codex stops with an error if it does not know one
// of these names, so a new version cannot quietly skip them.
const CODEX_OFF = [
  'shell_tool', 'unified_exec', 'code_mode_host', 'view_image', 'apps', 'plugins', 'remote_plugin', 'hooks',
  'image_generation', 'multi_agent', 'goals', 'browser_use', 'browser_use_external', 'computer_use',
  'in_app_browser', 'collaboration_modes', 'sleep_tool', 'memories', 'tool_suggest', 'skill_mcp_dependency_install',
];

export const PROVIDERS = {
  claude: {
    args: (system) => [
      '-p', '--model', 'haiku', '--tools', '', '--strict-mcp-config', '--setting-sources', '', '--safe-mode',
      '--disable-slash-commands', '--no-session-persistence', '--output-format', 'json', '--system-prompt', system,
    ],
    input: (_system, prompt) => prompt,
    answer(stdout) {
      const result = JSON.parse(stdout);
      return result.is_error ? null : result.result;
    },
  },
  codex: {
    args: () => [
      'exec', '--ephemeral', '--ignore-user-config', '--ignore-rules', '--skip-git-repo-check', '--strict-config', '--json',
      '-c', 'default_permissions="closed"',
      '-c', 'permissions.closed.filesystem={":minimal"="read"}',
      '-c', 'permissions.closed.network.enabled=false',
      '-c', 'approval_policy="never"',
      '-c', 'web_search="disabled"',
      '-c', 'project_doc_max_bytes=0',
      '-c', 'model_reasoning_effort="low"',
      ...CODEX_OFF.flatMap((name) => ['--disable', name]),
      '-',
    ],
    input: (system, prompt) => `${system}\n\nAnswer from the text below only. Do not use tools.\n\n${prompt}`,
    answer(stdout) {
      let text = null;
      for (const line of stdout.split('\n')) {
        if (!line.trim()) continue;
        const event = JSON.parse(line);
        if (event.type !== 'item.completed') continue;
        if (event.item.type === 'agent_message') text = event.item.text;
        // Anything else means a tool ran. Drop the whole answer.
        else if (event.item.type !== 'reasoning' && event.item.type !== 'error') return null;
      }
      return text;
    },
  },
};

const SIGNED_OUT = /not (logged|signed) in|please run \/login|login required|codex login|401 unauthorized|authentication_error|oauth token/i;

function environment(config, program) {
  const env = {
    HOME: homedir(),
    USER: userInfo().username,
    LANG: 'en_US.UTF-8',
    TMPDIR: tmpdir(),
    PATH: [dirname(process.execPath), dirname(program), '/usr/bin', '/bin', '/usr/sbin', '/sbin'].join(delimiter),
  };
  for (const name of ['CLAUDE_CONFIG_DIR', 'CODEX_HOME']) if (config[name]) env[name] = config[name];
  return env;
}

/** Runs one request. Resolves to { ok: true, text } or { ok: false, error }. */
export function ask(request, config, { deadline = DEADLINE_MS, signal } = {}) {
  const provider = Object.hasOwn(PROVIDERS, request.provider) ? PROVIDERS[request.provider] : null;
  const { system, prompt } = request;
  if (!provider || typeof system !== 'string' || typeof prompt !== 'string' || !prompt.trim()) {
    return Promise.resolve({ ok: false, error: 'bad_request' });
  }
  const program = config[request.provider];
  if (!program) return Promise.resolve({ ok: false, error: 'not_installed' });

  const cwd = mkdtempSync(join(tmpdir(), 'reachos-ai-'));
  return new Promise((resolve) => {
    let stdout = '';
    let stderr = '';
    let failure = null;
    // Its own process group, so programs it starts end with it.
    const child = spawn(program, provider.args(system), { cwd, env: environment(config, program), detached: true });
    let finished = false;
    const stop = (error) => {
      if (finished) return;
      failure ??= error;
      try {
        process.kill(-child.pid, 'SIGKILL');
      } catch {
        // Already gone.
      }
    };
    const timer = setTimeout(() => stop('timeout'), deadline);
    signal?.addEventListener('abort', () => stop('cancelled'));
    child.stdout.setEncoding('utf8').on('data', (chunk) => {
      stdout += chunk;
      if (stdout.length > MAX_OUTPUT_CHARS) stop('failed');
    });
    child.stderr.setEncoding('utf8').on('data', (chunk) => {
      stderr = (stderr + chunk).slice(-4000);
    });
    child.stdin.on('error', () => {});
    child.stdin.end(provider.input(system, prompt));

    const finish = (code, spawnError) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      rmSync(cwd, { recursive: true, force: true });
      if (spawnError) return resolve({ ok: false, error: 'not_installed' });
      if (failure) return resolve({ ok: false, error: failure });
      let text = null;
      try {
        text = code === 0 ? provider.answer(stdout) : null;
      } catch {
        // Not the output we know.
      }
      if (typeof text === 'string' && text.trim() && text.length <= MAX_ANSWER_CHARS) return resolve({ ok: true, text });
      resolve({ ok: false, error: SIGNED_OUT.test(stdout + stderr) ? 'signed_out' : 'failed' });
    };
    child.on('error', (error) => finish(null, error));
    child.on('close', (code) => finish(code));
  });
}

/** Chrome's format: a 4-byte length, then JSON. */
export function encode(message) {
  const body = Buffer.from(JSON.stringify(message));
  const length = Buffer.alloc(4);
  length.writeUInt32LE(body.length);
  return Buffer.concat([length, body]);
}

/**
 * The macOS installer runs for every user and cannot see their PATH, so the
 * helper it installs looks in the usual places each time it starts.
 */
export function discover(home = homedir(), system = ['/opt/homebrew/bin', '/usr/local/bin']) {
  const nvm = join(home, '.nvm/versions/node');
  const versions = existsSync(nvm) ? readdirSync(nvm).sort((a, b) => b.localeCompare(a, 'en', { numeric: true })) : [];
  const dirs = [
    ...['.local/bin', '.claude/local', '.npm-global/bin', '.bun/bin', '.volta/bin'].map((d) => join(home, d)),
    ...system,
    ...versions.map((v) => join(nvm, v, 'bin')),
  ];
  const find = (name) => dirs.map((d) => join(d, name)).find((file) => {
    try {
      accessSync(file, constants.X_OK);
      return true;
    } catch {
      return false;
    }
  }) ?? null;
  return { claude: find('claude'), codex: process.platform === 'darwin' ? find('codex') : null };
}

function main() {
  const saved = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'config.json'), 'utf8'));
  const config = saved.discover ? discover() : saved;
  const abort = new AbortController();
  let buffer = Buffer.alloc(0);
  let started = false;
  const reply = (message) => process.stdout.write(encode(message), () => process.exit(0));

  process.stdin.on('data', async (chunk) => {
    if (started) return;
    buffer = Buffer.concat([buffer, chunk]);
    if (buffer.length < 4) return;
    const length = buffer.readUInt32LE();
    if (length > MAX_REQUEST_BYTES) {
      started = true;
      return reply({ ok: false, error: 'too_long' });
    }
    if (buffer.length < 4 + length) return;
    started = true;
    let request = null;
    try {
      request = JSON.parse(buffer.subarray(4, 4 + length).toString('utf8'));
    } catch {
      // Handled below.
    }
    if (request?.type === 'status') return reply({ ok: true, claude: existsSync(config.claude ?? ''), codex: existsSync(config.codex ?? '') });
    reply(request?.type === 'ask' ? await ask(request, config, { signal: abort.signal }) : { ok: false, error: 'bad_request' });
  });
  // Chrome closed the connection: stop the AI too.
  const cancel = () => {
    abort.abort();
    if (!started) process.exit(0);
  };
  process.stdin.on('end', cancel);
  process.on('SIGTERM', cancel);
}

// The home folder can be a link, so compare real paths.
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main();
