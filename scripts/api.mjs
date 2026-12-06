#!/usr/bin/env node
// Searches everything a Glyph plugin can use or change: manifest fields,
// permissions, script functions and events, look parts (spacing, corners,
// home, sidebar, tabs), style sheet hooks and variables, icon names, Glyph's
// text keys (for `strings` and `hide`) and the plugin docs.
//
//   node api.mjs toast                   functions, texts, docs about toasts
//   node api.mjs spacing --kind part     only look parts
//   node api.mjs heart --kind icon
//   node api.mjs "sleep timer" --kind text
//   node api.mjs --kinds                 what kinds there are
//   node api.mjs player --json --limit 100
//
// Options: --kind <k> (start of a kind: function, event, field, permission,
// part, css, icon, text, doc, script ...), --limit <n> (default 25), --json,
// --full (do not shorten texts).
//
// Reads reference.json next to this folder (glyph-plugins), else downloads it
// from GitHub (cached for a day). Without a clone of this repo:
//   curl -fsSLO https://raw.githubusercontent.com/glyphmusic/plugins/main/scripts/api.mjs
//   node api.mjs <words>
// No dependencies: Node 20+.

import {readFileSync, writeFileSync, existsSync, statSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';

const REMOTE = 'https://raw.githubusercontent.com/glyphmusic/plugins/main/reference.json';
const args = process.argv.slice(2);
const opt = {kind: '', limit: 25, json: false, full: false, kinds: false};
const words = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '-h' || a === '--help') { help(); process.exit(0); }
  if (a === '--kind') opt.kind = (args[++i] ?? '').toLowerCase();
  else if (a === '--limit') opt.limit = Number(args[++i]) || 25;
  else if (a === '--json') opt.json = true;
  else if (a === '--full') opt.full = true;
  else if (a === '--kinds') opt.kinds = true;
  else words.push(...a.toLowerCase().split(/\s+/).filter(Boolean));
}
function help() {
  console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').filter((l) => l.startsWith('//')).map((l) => l.slice(3)).join('\n'));
}

async function reference() {
  const here = dirname(fileURLToPath(import.meta.url));
  for (const p of [join(here, '..', 'reference.json'), join(here, 'reference.json'), 'reference.json']) if (existsSync(p)) return JSON.parse(readFileSync(p, 'utf8'));
  const cache = join(tmpdir(), 'glyph-plugin-reference.json');
  if (existsSync(cache) && Date.now() - statSync(cache).mtimeMs < 864e5) return JSON.parse(readFileSync(cache, 'utf8'));
  const r = await fetch(REMOTE, {headers: {'user-agent': 'glyph-plugin-api'}});
  if (!r.ok) { console.error(`api: cannot download ${REMOTE} (HTTP ${r.status})`); process.exit(1); }
  const text = await r.text();
  writeFileSync(cache, text);
  return JSON.parse(text);
}

const {entries} = await reference();
if (opt.kinds) {
  const c = {};
  for (const e of entries) c[e.kind] = (c[e.kind] ?? 0) + 1;
  for (const [k, n] of Object.entries(c)) console.log(`${k.padEnd(18)} ${n}`);
  process.exit(0);
}
if (!words.length && !opt.kind) { help(); process.exit(1); }

// Code-facing things first; Glyph's texts and icons are many, so they come later.
const WEIGHT = {function: 6, event: 6, field: 6, permission: 6, script: 5, 'spacing part': 5, 'corner part': 5, 'home part': 5, 'sidebar part': 5, 'tab part': 5, 'sidebar position': 4, 'settings page': 5, 'row type': 5, menu: 5, 'css hook': 5, 'css variable': 5, wasm: 3, doc: 2, icon: 2, text: 1};
const pool = entries.filter((e) => !opt.kind || e.kind.startsWith(opt.kind) || e.kind.includes(opt.kind));
function score(e, need) {
  const name = e.name.toLowerCase(), text = e.text.toLowerCase();
  let s = 0, hits = 0;
  for (const w of words) {
    const inName = name.includes(w), inText = text.includes(w);
    if (!inName && !inText) continue;
    hits++;
    s += inName ? 20 + (name === w ? 60 : 0) + (name.split(/[.\-_ ›\[\]]+/).includes(w) ? 15 : 0) : 3;
  }
  if (hits < need) return 0;
  // Texts plugins may not touch go last.
  return s + (WEIGHT[e.kind] ?? 1) * 4 - (e.kind === 'text' && text.includes('(protected') ? 3 : 0);
}
let need = words.length, found = [];
while (need > 0) {
  found = pool.map((e) => [score(e, need), e]).filter(([s]) => s > 0);
  if (found.length) break;
  need--;
}
if (!words.length) found = pool.map((e) => [1, e]);
found.sort((a, b) => b[0] - a[0] || a[1].kind.localeCompare(b[1].kind) || a[1].name.localeCompare(b[1].name));
const shown = found.slice(0, opt.limit).map(([, e]) => e);

if (opt.json) { console.log(JSON.stringify(shown, null, 1)); process.exit(0); }
if (!shown.length) { console.log('nothing found; try fewer or other words, or --kinds'); process.exit(1); }
if (need < words.length) console.log(`(nothing has all the words; showing what has ${need} of ${words.length})\n`);
const cut = (s, n) => (opt.full || s.length <= n ? s : `${s.slice(0, n - 1)}…`);
for (const e of shown) {
  const perm = e.perm && e.perm !== 'none' ? ` [${e.perm}]` : '';
  console.log(`${e.kind.padEnd(14)} ${e.name}${perm}`);
  if (e.text) console.log(`               ${cut(e.text, 220)}`);
  if (e.url) console.log(`               ${e.url}`);
}
if (found.length > shown.length) console.log(`\n… ${found.length - shown.length} more (--limit ${found.length}, or narrow with --kind)`);
