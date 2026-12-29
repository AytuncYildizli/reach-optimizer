// Run: node --test tools/local-ai
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { ask, discover, encode } from './host.mjs';

const here = import.meta.dirname;
const dir = mkdtempSync(join(tmpdir(), 'reachos-test-'));
after(() => rmSync(dir, { recursive: true, force: true }));

/** A stand-in for claude or codex. `body` is JavaScript with `args` and `input`. */
function program(name, body) {
  const file = join(dir, name);
  writeFileSync(file, `#!${process.execPath}\nconst args = process.argv.slice(2);\nconst input = require('fs').readFileSync(0, 'utf8');\n${body}\n`);
  chmodSync(file, 0o755);
  return file;
}
const request = (provider) => ({ type: 'ask', provider, system: 'SYSTEM', prompt: 'My post; $(touch /tmp/x)' });
const events = (...items) => items.map((item) => `console.log(${JSON.stringify(JSON.stringify({ type: 'item.completed', item }))});`).join('\n');

test('claude gets the text on stdin, no tools, an empty folder and a short environment', async () => {
  process.env.REACHOS_TEST_SECRET = 'secret';
  const claude = program('claude', `console.log(JSON.stringify({ is_error: false, result: JSON.stringify({ args, input, env: Object.keys(process.env), files: require('fs').readdirSync('.') }) }));`);
  const answer = await ask(request('claude'), { claude });
  assert.equal(answer.ok, true);
  const seen = JSON.parse(answer.text);
  assert.equal(seen.input, 'My post; $(touch /tmp/x)');
  assert.ok(!seen.args.includes(seen.input), 'text is not on the command line');
  assert.equal(seen.args[seen.args.indexOf('--tools') + 1], '');
  assert.equal(seen.args[seen.args.indexOf('--setting-sources') + 1], '');
  assert.deepEqual(seen.files, []);
  assert.ok(!seen.env.includes('REACHOS_TEST_SECRET'));
  assert.ok(!seen.env.some((name) => /KEY|TOKEN/.test(name)));
});

test('codex runs behind the closed profile with its tools off', async () => {
  const codex = program('codex', `console.log(JSON.stringify({ type: 'item.completed', item: { type: 'agent_message', text: JSON.stringify(args) } }));`);
  const args = JSON.parse((await ask(request('codex'), { codex })).text);
  assert.ok(args.includes('default_permissions="closed"'));
  assert.ok(args.includes('permissions.closed.filesystem={":minimal"="read"}'));
  for (const name of ['shell_tool', 'unified_exec', 'view_image', 'apps', 'computer_use']) assert.equal(args[args.indexOf(name) - 1], '--disable');
  assert.ok(!args.some((arg) => /danger|bypass/.test(arg)));
});

test('a codex answer is dropped when a tool ran', async () => {
  const text = { type: 'agent_message', text: 'file content' };
  const clean = program('codex-clean', events({ type: 'reasoning', text: '' }, text));
  assert.deepEqual(await ask(request('codex'), { codex: clean }), { ok: true, text: 'file content' });
  for (const type of ['command_execution', 'mcp_tool_call', 'web_search', 'something_new']) {
    const codex = program(`codex-${type}`, events({ type }, text));
    assert.deepEqual(await ask(request('codex'), { codex }), { ok: false, error: 'failed' });
  }
});

test('errors have a name the extension knows', async () => {
  const signedOut = program('signed-out', `console.log(JSON.stringify({ is_error: true, result: 'Not logged in · Please run /login' })); process.exit(1);`);
  assert.deepEqual(await ask(request('claude'), { claude: signedOut }), { ok: false, error: 'signed_out' });
  const signedOutCodex = program('signed-out-codex', `console.error('Error: Not logged in. Run \`codex login\`'); process.exit(1);`);
  assert.deepEqual(await ask(request('codex'), { codex: signedOutCodex }), { ok: false, error: 'signed_out' });
  assert.deepEqual(await ask(request('claude'), { claude: program('odd', `console.log('hello');`) }), { ok: false, error: 'failed' });
  assert.deepEqual(await ask(request('claude'), { claude: join(dir, 'missing') }), { ok: false, error: 'not_installed' });
  assert.deepEqual(await ask(request('claude'), {}), { ok: false, error: 'not_installed' });
  for (const provider of ['sh', '__proto__', 'constructor', undefined]) assert.deepEqual(await ask(request(provider), { sh: '/bin/sh' }), { ok: false, error: 'bad_request' });
  assert.deepEqual(await ask({ ...request('claude'), prompt: ' ' }, { claude: signedOut }), { ok: false, error: 'bad_request' });
});

test('a slow program is stopped together with what it started', async () => {
  const pidFile = join(dir, 'pid');
  const claude = program('slow', `const c = require('child_process').spawn('sleep', ['30']); require('fs').writeFileSync(${JSON.stringify(pidFile)}, String(c.pid)); setTimeout(() => {}, 30000);`);
  assert.deepEqual(await ask(request('claude'), { claude }, { deadline: 700 }), { ok: false, error: 'timeout' });
  await new Promise((resolve) => setTimeout(resolve, 100));
  assert.throws(() => process.kill(Number(readFileSync(pidFile, 'utf8')), 0));
});

test('closing the connection stops the AI', async () => {
  const pidFile = join(dir, 'pid2');
  writeFileSync(join(dir, 'config.json'), JSON.stringify({ claude: program('waits', `require('fs').writeFileSync(${JSON.stringify(pidFile)}, String(process.pid)); setTimeout(() => {}, 30000);`) }));
  copyFileSync(join(here, 'host.mjs'), join(dir, 'host.mjs'));
  const child = spawn(process.execPath, [join(dir, 'host.mjs')]);
  child.stdin.write(encode(request('claude')));
  while (!existsSync(pidFile) || !readFileSync(pidFile, 'utf8')) await new Promise((resolve) => setTimeout(resolve, 20));
  child.stdin.end();
  await new Promise((resolve) => child.on('close', resolve));
  assert.throws(() => process.kill(Number(readFileSync(pidFile, 'utf8')), 0));
});

test('the packaged helper finds programs in the usual places', () => {
  const user = join(dir, 'user');
  assert.deepEqual(discover(user, []), { claude: null, codex: null });
  for (const v of ['v9.0.0', 'v22.1.0']) {
    mkdirSync(join(user, '.nvm/versions/node', v, 'bin'), { recursive: true });
    copyFileSync(program('found', ''), join(user, '.nvm/versions/node', v, 'bin/claude'));
  }
  assert.equal(discover(user, []).claude, join(user, '.nvm/versions/node/v22.1.0/bin/claude'));
});

const home = join(dir, "it's home");
const install = (...args) =>
  spawnSync(process.execPath, [join(here, 'install.mjs'), ...args], { env: { HOME: home, PATH: join(dir, 'bin') }, encoding: 'utf8' });
const browser = join(home, process.platform === 'darwin' ? 'Library/Application Support/Google/Chrome' : '.config/google-chrome');
const manifest = join(browser, 'NativeMessagingHosts/com.reachos.local_ai.json');

function send(buffer) {
  return new Promise((resolve) => {
    const child = spawn(JSON.parse(readFileSync(manifest, 'utf8')).path, { env: {} });
    const chunks = [];
    child.stdout.on('data', (chunk) => chunks.push(chunk));
    child.on('close', () => {
      const out = Buffer.concat(chunks);
      resolve(out.length ? JSON.parse(out.subarray(4, 4 + out.readUInt32LE()).toString()) : null);
    });
    child.stdin.on('error', () => {});
    child.stdin.write(buffer);
  });
}

test('install, use through Chrome\'s format, uninstall', async () => {
  mkdirSync(browser, { recursive: true });
  mkdirSync(join(dir, 'bin'));
  assert.equal(install().status, 1, 'needs Claude Code or Codex');
  copyFileSync(program('claude-ok', `console.log(JSON.stringify({ result: 'Merhaba ' + input }));`), join(dir, 'bin/claude'));
  assert.equal(install('--extension-id', 'not-an-id').status, 1);
  const extra = 'a'.repeat(32);
  assert.equal(install('--extension-id', extra).status, 0);
  assert.deepEqual(JSON.parse(readFileSync(manifest, 'utf8')).allowed_origins, ['chrome-extension://ligaanjkjpgaieabfmbeecehhhfoiecf/', `chrome-extension://${extra}/`]);
  assert.equal(statSync(join(home, '.reachos/local-ai')).mode & 0o077, 0);

  assert.deepEqual(await send(encode({ type: 'status' })), { ok: true, claude: true, codex: false });
  assert.deepEqual(await send(encode({ ...request('claude'), prompt: 'dünya 🌍' })), { ok: true, text: 'Merhaba dünya 🌍' });
  assert.deepEqual(await send(encode({ type: 'run', command: 'id' })), { ok: false, error: 'bad_request' });
  assert.deepEqual(await send(encode({ ...request('claude'), prompt: 'x'.repeat(70_000) })), { ok: false, error: 'too_long' });

  symlinkSync(process.execPath, join(dir, 'bin/node'));
  assert.equal(install().status, 0);
  assert.match(readFileSync(join(home, '.reachos/local-ai/start.sh'), 'utf8'), /bin\/node' /, 'keeps the path that survives an update');
  rmSync(join(dir, 'bin/claude'));
  assert.deepEqual(await send(encode({ type: 'status' })), { ok: true, claude: false, codex: false });

  writeFileSync(join(home, '.reachos/local-ai/mine.txt'), '');
  assert.equal(install('--uninstall').status, 0);
  assert.ok(!existsSync(manifest) && !existsSync(join(home, '.reachos/local-ai/start.sh')));
  assert.ok(existsSync(join(home, '.reachos/local-ai/mine.txt')), 'leaves other files');
  rmSync(join(home, '.reachos/local-ai/mine.txt'));
  assert.equal(install('--uninstall').status, 0);
  assert.ok(!existsSync(join(home, '.reachos')));
});
