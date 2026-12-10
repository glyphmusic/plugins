#!/usr/bin/env node
// Takes screenshots of a plugin inside Glyph, so you (or an AI agent) can see
// how it looks and fix it. It serves the plugin folder on localhost, opens
// Glyph's demo app with `?plugin=<that folder>` in a headless Chrome / Edge /
// Chromium and saves PNGs of the main screens into ./preview/.
//
//   node preview.mjs                       the plugin in this folder, every screen
//   node preview.mjs path/to/plugin        another folder
//   node preview.mjs --page player --size phone
//   node preview.mjs --app http://localhost:5173/
//
// Options:
//   --app <url>      the demo app (default $GLYPH_APP or http://localhost:5173/).
//                    Start one with: npm --prefix glyph-apps/glyph-ui run dev
//   --page <name>    only one screen: home, list, player, settings, plugin-settings,
//                    page, or settings/<page> (like settings/playback)
//   --size <s>       desktop (1440x900), phone (390x844) or WxH; default: both
//   --out <dir>      where the PNGs go (default ./preview)
//   --browser <exe>  Chrome, Edge or Chromium (default: found by itself, or $CHROME)
//   --wait <ms>      extra wait before each shot (default 1200)
//   --lang <code>    the app's language: en, de, fr ... (default en)
//   --format <f>     png (default) or jpeg (smaller, for sending to an AI)
//
// Prints one line per PNG and any problems the app reported (missing files,
// console errors). The plugin's code does not run in the demo: settings show
// their default values and its own page stays empty.
// No dependencies: Node 22+ (uses the built-in WebSocket).

import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, writeFileSync, mkdtempSync, rmSync, statSync} from 'node:fs';
import {join, resolve, extname, normalize, sep} from 'node:path';
import {tmpdir} from 'node:os';

// ---- options ---------------------------------------------------------------
const args = process.argv.slice(2);
const opt = {app: process.env.GLYPH_APP || 'http://localhost:5173/', page: '', size: '', out: 'preview', browser: process.env.CHROME || '', wait: 1200, lang: 'en', format: 'png'};
let folder = '.';
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '-h' || a === '--help') {
    console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\n').filter((l) => l.startsWith('//')).map((l) => l.slice(3)).join('\n'));
    process.exit(0);
  }
  if (a.startsWith('--')) {
    const k = a.slice(2);
    if (!(k in opt)) fail(`unknown option ${a} (see --help)`);
    opt[k] = k === 'wait' ? Number(args[++i]) : args[++i];
  } else folder = a;
}
folder = resolve(folder);
const manifestFile = join(folder, 'glyph-plugin.json');
if (!existsSync(manifestFile)) fail(`no glyph-plugin.json in ${folder}`);
let manifest;
try { manifest = JSON.parse(readFileSync(manifestFile, 'utf8')); } catch (e) { fail(`glyph-plugin.json is not valid JSON: ${e.message}`); }
const app = opt.app.endsWith('/') ? opt.app : `${opt.app}/`;

function fail(msg) {
  console.error(`preview: ${msg}`);
  process.exit(1);
}

const SIZES = {desktop: [1440, 900], phone: [390, 844]};
const sizes = opt.size ? [opt.size] : ['desktop', 'phone'];
for (const s of sizes) if (!SIZES[s] && !/^\d+x\d+$/.test(s)) fail(`--size ${s}: use desktop, phone or WxH`);
const dims = (s) => SIZES[s] ?? s.split('x').map(Number);

// ---- the plugin folder on localhost (CORS on, like a raw GitHub file) -------
const TYPES = {'.json': 'application/json', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf', '.wasm': 'application/wasm'};
const server = createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') { res.writeHead(204, {'Access-Control-Allow-Headers': '*'}); return res.end(); }
  const path = normalize(join(folder, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (!(path === folder || path.startsWith(folder + sep)) || !existsSync(path) || !statSync(path).isFile()) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, {'Content-Type': TYPES[extname(path).toLowerCase()] ?? 'application/octet-stream'});
  res.end(readFileSync(path));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const pluginUrl = `http://127.0.0.1:${server.address().port}/`;

// The app must be up before we start a browser.
try {
  const r = await fetch(app);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
} catch (e) {
  server.close();
  fail(`the demo app at ${app} does not answer (${e.cause?.code ?? e.message}).\n  Start it: npm --prefix glyph-apps/glyph-ui run dev -- --port 5173\n  or pass --app <url>.`);
}

// ---- a headless browser over the DevTools protocol --------------------------
function findBrowser() {
  if (opt.browser) return opt.browser;
  const c = process.platform === 'win32'
    ? [`${process.env.PROGRAMFILES}\\Google\\Chrome\\Application\\chrome.exe`, `${process.env['PROGRAMFILES(X86)']}\\Google\\Chrome\\Application\\chrome.exe`, `${process.env.LOCALAPPDATA}\\Google\\Chrome\\Application\\chrome.exe`, `${process.env['PROGRAMFILES(X86)']}\\Microsoft\\Edge\\Application\\msedge.exe`, `${process.env.PROGRAMFILES}\\Microsoft\\Edge\\Application\\msedge.exe`]
    : process.platform === 'darwin'
      ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge']
      : ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium', '/usr/bin/microsoft-edge'];
  return c.find((p) => p && existsSync(p)) ?? fail('no Chrome, Edge or Chromium found; pass --browser <path> or set CHROME');
}
const profile = mkdtempSync(join(tmpdir(), 'glyph-preview-'));
const browser = spawn(findBrowser(), ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio', '--disable-gpu', `--lang=${opt.lang}`, `--accept-lang=${opt.lang}`, 'about:blank'], {stdio: ['ignore', 'ignore', 'pipe']});
const wsUrl = await new Promise((ok, no) => {
  let buf = '';
  const t = setTimeout(() => no(new Error('the browser did not start')), 20000);
  browser.stderr.on('data', (d) => {
    buf += d;
    const m = /DevTools listening on (ws:\/\/\S+)/.exec(buf);
    if (m) { clearTimeout(t); ok(m[1]); }
  });
  browser.on('exit', (c) => no(new Error(`the browser stopped (${c})`)));
}).catch((e) => { server.close(); fail(e.message); });

const ws = new WebSocket(wsUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(new Error('cannot talk to the browser')); });
let nextId = 0;
const waiting = new Map();
const listeners = new Set();
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && waiting.has(msg.id)) {
    const {ok, no} = waiting.get(msg.id);
    waiting.delete(msg.id);
    msg.error ? no(new Error(msg.error.message)) : ok(msg.result);
  } else for (const l of listeners) l(msg);
};
const send = (method, params = {}, sessionId) => new Promise((ok, no) => {
  const id = ++nextId;
  waiting.set(id, {ok, no});
  ws.send(JSON.stringify({id, method, params, sessionId}));
});

const {targetId} = await send('Target.createTarget', {url: 'about:blank'});
const {sessionId} = await send('Target.attachToTarget', {targetId, flatten: true});
const page = (m, p) => send(m, p, sessionId);
await page('Page.enable');
await page('Runtime.enable');
// No first-start tips over the screens (CoachMark.svelte keys).
await page('Page.addScriptToEvaluateOnNewDocument', {source: `try { for (const k of ['glyph.guide.home_v1', 'glyph.np_guide_v1', 'glyph.guide.mobile_v1', 'glyph.guide.mobile_np_v1', 'glyph.auto_plugin.seen.jolly']) localStorage.setItem(k, '1'); } catch {}`});
await page('Emulation.setLocaleOverride', {locale: opt.lang}).catch(() => {});

const problems = new Set();
listeners.add((msg) => {
  if (msg.sessionId !== sessionId) return;
  if (msg.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(msg.params.type)) {
    const text = msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ');
    if (/\[demo plugin\]/.test(text)) problems.add(text.replace('[demo plugin] ', '').slice(0, 300));
  }
  if (msg.method === 'Runtime.exceptionThrown') problems.add(`page error: ${msg.params.exceptionDetails.exception?.description?.split('\n')[0] ?? msg.params.exceptionDetails.text}`);
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const evaluate = async (expression) => (await page('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true})).result.value;

async function open(path, [w, h], phone) {
  await page('Emulation.setDeviceMetricsOverride', {width: w, height: h, deviceScaleFactor: phone ? 2 : 1, mobile: phone});
  await page('Emulation.setTouchEmulationEnabled', {enabled: phone});
  const u = new URL(path, app);
  u.searchParams.set('plugin', pluginUrl);
  const url = u.href;
  await page('Page.navigate', {url: 'about:blank'});
  await page('Page.navigate', {url});
  // Ready: the app is drawn and the plugin state was read.
  for (let i = 0; i < 100; i++) {
    if (await evaluate(`!!document.querySelector('[data-skin]') && document.readyState === 'complete'`).catch(() => false)) break;
    await sleep(100);
  }
  await sleep(opt.wait);
}

async function shot(name) {
  const jpeg = opt.format === 'jpeg' || opt.format === 'jpg';
  const {data} = await page('Page.captureScreenshot', jpeg ? {format: 'jpeg', quality: 80} : {format: 'png'});
  const file = resolve(opt.out, `${name}.${jpeg ? 'jpg' : 'png'}`);
  writeFileSync(file, Buffer.from(data, 'base64'));
  console.log(file);
}

// ---- the screens -----------------------------------------------------------
const id = manifest.id;
const ownSettings = !!manifest.main && (manifest.settings ?? []).some((s) => (s.page ?? 'own') === 'own');
const glyphPages = [...new Set((manifest.main ? manifest.settings ?? [] : []).map((s) => s.page ?? 'own').filter((p) => p !== 'own').map((p) => p.split('.')[0]))];
const SCREENS = {
  home: {path: '/'},
  list: {path: '/playlist/pl-1'},
  player: {path: '/playing'},
  settings: {path: `/#settings/plugins/installed/${encodeURIComponent(id)}`},
  ...(ownSettings ? {'plugin-settings': {path: `/#settings/plugins/${encodeURIComponent(id)}`}} : {}),
  ...Object.fromEntries(glyphPages.map((p) => [`settings/${p}`, {path: `/#settings/${p}`}])),
  ...(manifest.page && manifest.main ? {page: {path: '/?plugin-page'}} : {}),
};
let names = Object.keys(SCREENS);
if (opt.page) {
  if (opt.page.startsWith('settings/') && !SCREENS[opt.page]) SCREENS[opt.page] = {path: `/#${opt.page}`};
  if (!SCREENS[opt.page]) fail(`--page ${opt.page}: this plugin has ${names.join(', ')}`);
  names = [opt.page];
}

mkdirSync(opt.out, {recursive: true});
try {
  for (const size of sizes) {
    const phone = size === 'phone' || (dims(size)[0] < 700);
    for (const n of names) {
      // Phones: settings pages are the same rows; keep the set small unless asked.
      if (phone && !opt.page && !opt.size && !['home', 'player', 'page'].includes(n)) continue;
      const s = SCREENS[n];
      await open(s.path, dims(size), phone);
      await shot(`${n.replace('/', '-')}-${size}`);
    }
  }
} finally {
  ws.close();
  browser.kill();
  server.close();
  await sleep(300);
  try { rmSync(profile, {recursive: true, force: true}); } catch { /* the browser may still hold it */ }
}
if (problems.size) {
  console.log('\nproblems:');
  for (const p of problems) console.log(`  - ${p}`);
}
