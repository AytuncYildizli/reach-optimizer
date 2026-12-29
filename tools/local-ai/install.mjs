// Installs the ReachOS local AI helper for the current user. No admin rights, no downloads.
//
//   node install.mjs                       for the Chrome Web Store version
//   node install.mjs --extension-id <id>   also for an unpacked build
//   node install.mjs --uninstall
import { accessSync, chmodSync, constants, copyFileSync, existsSync, mkdirSync, realpathSync, rmdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, platform } from 'node:os';
import { delimiter, dirname, isAbsolute, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HOST = 'com.reachos.local_ai';
const STORE_ID = 'ligaanjkjpgaieabfmbeecehhhfoiecf';
const BROWSERS = {
  darwin: ['Google/Chrome', 'Chromium', 'Microsoft Edge', 'BraveSoftware/Brave-Browser'].map((b) => join('Library/Application Support', b)),
  linux: ['google-chrome', 'chromium', 'microsoft-edge', 'BraveSoftware/Brave-Browser'].map((b) => join('.config', b)),
}[platform()];

function fail(message) {
  console.error(message);
  process.exit(1);
}

function find(program) {
  for (const dir of (process.env.PATH ?? '').split(delimiter)) {
    if (!isAbsolute(dir)) continue;
    try {
      accessSync(join(dir, program), constants.X_OK);
      return join(dir, program);
    } catch {
      // Not here.
    }
  }
  return null;
}

if (!BROWSERS) fail('The helper runs on macOS and Linux only for now.');

const target = join(homedir(), '.reachos', 'local-ai');
const manifests = BROWSERS.map((b) => join(homedir(), b)).filter((b) => existsSync(b)).map((b) => join(b, 'NativeMessagingHosts', `${HOST}.json`));

const args = process.argv.slice(2);
if (args[0] === '--uninstall') {
  for (const file of [...manifests, ...['host.mjs', 'config.json', 'start.sh'].map((f) => join(target, f))]) rmSync(file, { force: true });
  for (const dir of [target, dirname(target)]) {
    try {
      rmdirSync(dir);
    } catch {
      // Missing, or holds files that are not ours.
    }
  }
  console.log('Removed the ReachOS local AI helper.');
  process.exit(0);
}

const ids = [STORE_ID];
for (let i = 0; i < args.length; i += 2) {
  if (args[i] !== '--extension-id' || !/^[a-p]{32}$/.test(args[i + 1] ?? '')) fail('Usage: node install.mjs [--extension-id <id>] | --uninstall');
  ids.push(args[i + 1]);
}
if (manifests.length === 0) fail('No supported browser found: Chrome, Chromium, Edge or Brave.');

const config = {
  claude: find('claude'),
  // The wall that keeps Codex away from files is only tested on macOS.
  codex: platform() === 'darwin' ? find('codex') : null,
  CLAUDE_CONFIG_DIR: process.env.CLAUDE_CONFIG_DIR,
  CODEX_HOME: process.env.CODEX_HOME,
};
if (!config.claude && !config.codex) fail('Neither Claude Code nor Codex was found. Install one of them, sign in, and run this again.');

mkdirSync(target, { recursive: true });
chmodSync(target, 0o700);
copyFileSync(join(dirname(fileURLToPath(import.meta.url)), 'host.mjs'), join(target, 'host.mjs'));
writeFileSync(join(target, 'config.json'), JSON.stringify(config, null, 2));
// Chrome starts programs without the terminal's PATH, so the path to Node is written out.
// process.execPath can name one version (Homebrew's Cellar) and break on the next update.
const onPath = find('node');
const node = onPath && realpathSync(onPath) === realpathSync(process.execPath) ? onPath : process.execPath;
const quote = (text) => `'${text.replaceAll("'", "'\\''")}'`;
const start = join(target, 'start.sh');
writeFileSync(start, `#!/bin/sh\nexec ${quote(node)} ${quote(join(target, 'host.mjs'))}\n`);
chmodSync(start, 0o700);

for (const file of manifests) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify({
    name: HOST,
    description: 'ReachOS local AI helper',
    path: start,
    type: 'stdio',
    allowed_origins: ids.map((id) => `chrome-extension://${id}/`),
  }, null, 2));
}
console.log(`Installed. Claude Code: ${config.claude ?? 'not found'}. Codex: ${config.codex ?? 'not found'}.`);
console.log('Go back to the ReachOS settings and press Test.');
