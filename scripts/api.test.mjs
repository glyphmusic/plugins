import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {PERMISSIONS} from './manifest.mjs';

const api = (...a) => execFileSync(process.execPath, [fileURLToPath(new URL('./api.mjs', import.meta.url)), ...a], {encoding: 'utf8'});
const ref = JSON.parse(readFileSync(new URL('../reference.json', import.meta.url), 'utf8'));
const has = (kind, name) => ref.entries.some((e) => e.kind === kind && e.name === name);

test('reference.json has the plugin API, looks and texts', () => {
  for (const f of ['ui.toast', 'player.skip', 'storage.set', 'net.fetch']) assert.ok(has('function', f), f);
  for (const p of PERMISSIONS) assert.ok(has('permission', p), p);
  assert.ok(has('event', 'track'));
  assert.ok(has('spacing part', 'rows') && has('corner part', 'covers'));
  assert.ok(has('field', 'look.spacings') && has('icon', 'heart') && has('text', 'home.greeting'));
});

test('api.mjs finds functions, parts and Glyph text keys', () => {
  assert.match(api('toast', '--limit', '3'), /ui\.toast/);
  assert.match(api('spacing', '--kind', 'spacing'), /spacing part\s+rows/);
  assert.match(api('sleep', '--kind', 'text'), /sleep\./);
  assert.match(api('welcome back', '--kind', 'text'), /home\.greeting/);
  assert.match(api('play', '--json', '--limit', '1'), /^\[/);
});

test('mcp.mjs answers initialize, lists its tools and searches', async () => {
  const {spawn} = await import('node:child_process');
  const p = spawn(process.execPath, [fileURLToPath(new URL('./mcp.mjs', import.meta.url))], {stdio: ['pipe', 'pipe', 'ignore']});
  let buf = '';
  const replies = new Map();
  p.stdout.on('data', (d) => {
    buf += d;
    let i;
    while ((i = buf.indexOf('\n')) >= 0) { const m = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1); replies.get(m.id)?.(m); }
  });
  const call = (id, method, params) => new Promise((ok) => { replies.set(id, ok); p.stdin.write(`${JSON.stringify({jsonrpc: '2.0', id, method, params})}\n`); });
  try {
    const init = await call(1, 'initialize', {protocolVersion: '2025-06-18', capabilities: {}, clientInfo: {name: 'test', version: '0'}});
    assert.equal(init.result.serverInfo.name, 'glyph-plugin');
    const tools = (await call(2, 'tools/list')).result.tools.map((t) => t.name);
    assert.deepEqual(tools, ['search_plugin_api', 'validate_plugin', 'preview_plugin']);
    const found = await call(3, 'tools/call', {name: 'search_plugin_api', arguments: {query: 'toast', limit: 3}});
    assert.match(found.result.content[0].text, /ui\.toast/);
  } finally {
    p.kill();
  }
});
