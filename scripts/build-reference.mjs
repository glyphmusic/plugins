#!/usr/bin/env node
// Builds reference.json: everything a plugin can use or change, for
// `node api.mjs <words>`. Run it in the Glyph workspace (glyph-apps and
// glyph-docs next to this repo) whenever the plugin API, the docs or
// Glyph's texts change, and commit the result:
//
//   node scripts/build-reference.mjs                 (from glyph-plugins)
//   node scripts/build-reference.mjs --apps ../glyph-apps --docs ../glyph-docs
//
// Sources:
//   schema/glyph-plugin.schema.json            manifest fields
//   glyph-apps/crates/glyph-core/src/plugin_policy.rs, plugin_host.rs, plugin_script.js
//                                              script functions, permissions, the glyph object
//   glyph-apps/crates/glyph-core/src/plugins/manifest.rs   parts, pages, row types, permissions
//   glyph-apps/assets/icons/ui/*.svg           icon names (look.icons)
//   glyph-apps/assets/i18n/en.toml             Glyph's text keys (strings, hide)
//   glyph-docs/plugins/*.md                    descriptions (tables) and doc sections
// No dependencies: Node 20+.

import {readFileSync, writeFileSync, readdirSync, existsSync} from 'node:fs';
import {join, dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '..');
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? resolve(process.argv[i + 1]) : d; };
const apps = arg('apps', resolve(repo, '../glyph-apps'));
const docs = arg('docs', resolve(repo, '../glyph-docs'));
const out = arg('out', join(repo, 'reference.json'));
for (const [n, p] of [['glyph-apps', apps], ['glyph-docs', docs]]) if (!existsSync(p)) { console.error(`build-reference: ${n} not found at ${p} (pass --${n.slice(6)} <path>)`); process.exit(1); }

const read = (...p) => readFileSync(join(...p), 'utf8').replace(/\r\n/g, '\n');
const core = join(apps, 'crates/glyph-core/src');
const DOCS_URL = 'https://docs.glyph.my/plugins/';

/** kind + name -> entry; texts from several sources are joined. */
const entries = new Map();
function add(kind, name, text = '', extra = {}) {
  const key = `${kind}\0${name}`;
  const e = entries.get(key) ?? {kind, name, text: ''};
  const t = clean(text);
  if (t && !e.text.includes(t)) e.text = e.text ? `${e.text} · ${t}` : t;
  for (const [k, v] of Object.entries(extra)) if (v != null && v !== '' && e[k] == null) e[k] = v;
  entries.set(key, e);
}
const clean = (s) => String(s ?? '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\s+/g, ' ').trim();
const slug = (h) => h.toLowerCase().replace(/[`*]/g, '').replace(/[^\p{L}\p{N}\s-]/gu, '').trim().replace(/\s+/g, '-');

// ---- docs: tables and sections -------------------------------------------
const TABLE_KINDS = {function: 'function', event: 'event', permission: 'permission', selector: 'css hook', variable: 'css variable', field: 'field', import: 'wasm', export: 'wasm'};
const docFiles = readdirSync(join(docs, 'plugins')).filter((f) => f.endsWith('.md'));
for (const f of docFiles) {
  const md = read(docs, 'plugins', f);
  const page = f === 'README.md' ? '' : f.replace(/\.md$/, '');
  const lines = md.split('\n');
  let heading = '', anchor = '', section = [], header = null;
  const flush = () => {
    if (!heading) return;
    const body = section.filter((l) => !l.startsWith('|') && !l.startsWith('```')).join(' ');
    add('doc', `${page || 'plugins'} › ${heading}`, body.slice(0, 400), {url: `${DOCS_URL}${page}${anchor ? `#${anchor}` : ''}`});
  };
  for (const line of lines) {
    const h = /^(#{1,3})\s+(.*)/.exec(line);
    if (h) { flush(); heading = clean(h[2].replace(/`/g, '')); anchor = h[1].length > 1 ? slug(h[2]) : ''; section = []; header = null; continue; }
    section.push(line);
    if (!line.startsWith('|')) { header = null; continue; }
    const cells = line.slice(1, line.trimEnd().endsWith('|') ? line.trimEnd().length - 1 : undefined).split(/(?<!\\)\|/).map((c) => c.trim());
    if (!header) { header = cells; continue; }
    if (/^-+$/.test(cells[0].replace(/[:\s]/g, ''))) continue;
    if (page === 'looks' && header[0] === 'Area' && header[1] === 'Parts' && heading === 'Hooks you can rely on') {
      for (const [, part] of (cells[1] ?? '').matchAll(/`([a-z][a-z-]+)`/g)) {
        const selector = part.startsWith('data-') ? `[${part}]` : `[data-part="${part}"]`;
        add('css hook', selector, cells[0], {url: `${DOCS_URL}looks#${anchor}`, section: heading});
      }
    }
    const kind = TABLE_KINDS[header[0].toLowerCase()] ?? null;
    const names = [...cells[0].matchAll(/`([^`]+)`/g)].map((m) => m[1]);
    if (!kind || !names.length) continue;
    const rest = header.slice(1).map((hd, i) => (cells[i + 1] && cells[i + 1] !== '–' ? `${hd}: ${cells[i + 1]}` : '')).filter(Boolean).join(' · ');
    const perm = /·\s*`([a-z_]+)`/.exec(heading)?.[1];
    for (const n of names) add(kind, n.replace(/^"|"$/g, ''), rest, {perm: kind === 'function' ? perm : undefined, url: `${DOCS_URL}${page}${anchor ? `#${anchor}` : ''}`, section: heading});
  }
  flush();
}

// ---- functions: the allowed list and their permission -----------------------
const policy = read(core, 'plugin_policy.rs');
const known = /fn known_function[\s\S]*?matches!\(f,([\s\S]*?)\)\s*\}/.exec(policy)[1];
const host = read(core, 'plugin_host.rs');
function permissionFor(fn) {
  // Mirrors plugin_host.rs permission_for.
  if (fn === 'ui.search' || fn === 'ui.open_artist') return 'search';
  if (fn === 'lyrics.publish') return 'lyrics_provider';
  return {player: 'playback', queue: 'playback', library: 'library', lyrics: 'library', stats: 'library', search: 'search', settings: 'settings', net: 'network', audio: 'audio', songs: 'songs'}[fn.split('.')[0]] ?? null;
}
if (!host.includes('pub fn permission_for')) console.warn('build-reference: permission_for moved; check permissionFor()');
const script = read(core, 'plugin_script.js');
const first = Object.fromEntries([...(/const FIRST = \{([\s\S]*?)\};/.exec(script)?.[1] ?? '').matchAll(/"([a-z_.]+)":\s*"([a-z_]+)"/g)].map((m) => [m[1], m[2]]));
for (const [, fn] of known.matchAll(/"([a-z_.]+)"/g)) {
  const perm = permissionFor(fn);
  const js = `glyph.${fn}(${first[fn] ? first[fn] : 'args'})`;
  add('function', fn, `Script: ${js}. Needs permission: ${perm ?? 'none'}.`, {perm: perm ?? 'none'});
}
// The glyph object's own helpers (glyph.on, glyph.toast …).
const obj = /const glyph = \{([\s\S]*?)\n  \};/.exec(script)?.[1] ?? '';
for (const m of obj.matchAll(/^\s*([a-zA-Z]+): (.+?),?$/gm)) {
  if (/ns\("/.test(m[2])) continue;
  add('script', `glyph.${m[1]}`, `glyph.${m[1]}: ${m[2].replace(/,\s*$/, '')}`, {url: `${DOCS_URL}scripts`});
}
add('script', 'glyph.call', 'glyph.call(fn, args): any function by name, like glyph.call("ui.toast", { text: "Hi" })', {url: `${DOCS_URL}scripts`});

// ---- manifest.rs lists -----------------------------------------------------
const manifest = read(core, 'plugins/manifest.rs');
const list = (name) => [...(new RegExp(`pub const ${name}: &\\[&str\\] = &\\[([\\s\\S]*?)\\];`).exec(manifest)?.[1] ?? '').matchAll(/"([^"]+)"/g)].map((m) => m[1]);
const lists = [
  ['permission', 'PERMISSIONS', 'a permission (manifest "permissions")'],
  ['spacing part', 'SPACING_PARTS', 'look.spacings key: space of this part, 0.5 tight to 2 airy (look.spacing for all). Needs min_app 0.16.0'],
  ['corner part', 'RADIUS_PARTS', 'look.radii key: corners of this part, 0 square to 2 round (look.radius for all). Needs min_app 0.14.0'],
  ['home part', 'HOME_PARTS', 'look.home: order or hide this part of the home page'],
  ['sidebar part', 'SIDEBAR_PARTS', 'look.sidebar: order or hide this sidebar entry'],
  ['tab part', 'TAB_PARTS', 'look.tabs: order or hide this phone tab'],
  ['sidebar position', 'SIDEBAR_POSITIONS', 'look.sidebar_position value'],
  ['settings page', 'PAGES', 'settings[].page: Glyph settings page a section joins ("own" = the plugin\'s own page)'],
  ['row type', 'ITEM_TYPES', 'settings[].items[].type: a settings row'],
  ['menu', 'MENUS', 'menus[].menu: the menu an entry goes in'],
];
for (const [kind, name, text] of lists) {
  const vals = list(name);
  if (!vals.length) console.warn(`build-reference: ${name} not found in manifest.rs`);
  for (const v of vals) add(kind, v, text, {url: kind.includes('part') || kind.includes('sidebar') ? `${DOCS_URL}looks` : `${DOCS_URL}manifest`});
}
const protectedKeys = [...(/const PROTECTED_KEYS: &\[&str\] = &\[([^\]]*)\]/.exec(manifest)?.[1] ?? '').matchAll(/"([^"]+)"/g)].map((m) => m[1]);

// ---- manifest fields (schema) ----------------------------------------------
const schema = JSON.parse(read(repo, 'schema/glyph-plugin.schema.json'));
const deref = (s) => (s?.$ref ? schema.$defs[s.$ref.split('/').pop()] : s);
function walk(s, path, depth = 0) {
  const description = s?.description;
  s = deref(s);
  if (!s || depth > 6) return;
  if (path) {
    const bits = [(description ?? s.description)?.replace(/\.$/, ''), s.enum ? `one of: ${s.enum.join(', ')}` : '', s.type ? `type: ${[].concat(s.type).join('/')}` : ''];
    if (s.minimum != null || s.maximum != null) bits.push(`range: ${s.minimum ?? ''}..${s.maximum ?? ''}`);
    add('field', path, bits.filter(Boolean).join('. '), {url: `${DOCS_URL}manifest`});
  }
  for (const [k, v] of Object.entries(s.properties ?? {})) walk(v, path ? `${path}.${k}` : k, depth + 1);
  if (s.items && !Array.isArray(s.items)) walk(s.items, `${path}[]`, depth + 1);
  for (const sub of [...(s.anyOf ?? []), ...(s.oneOf ?? [])]) if (deref(sub)?.properties) walk(sub, path, depth + 1);
}
walk(schema, '');

// ---- icons and texts ---------------------------------------------------------
for (const f of readdirSync(join(apps, 'assets/icons/ui')).filter((f) => f.endsWith('.svg')).sort()) {
  const n = f.slice(0, -4);
  add('icon', n, `Glyph icon; replace it with look.icons: { "${n}": "icons/${n}.svg" } (24×24, drawn as a mask)${n.endsWith('-fill') ? '; the "on" state of a toggle' : ''}`, {url: `${DOCS_URL}looks#icons`});
}
const toml = read(apps, 'assets/i18n/en.toml');
let texts = 0;
for (const m of toml.matchAll(/^"([^"]+)"\s*=\s*"((?:[^"\\]|\\.)*)"/gm)) {
  const locked = protectedKeys.some((p) => m[1].startsWith(p));
  add('text', m[1], `"${m[2].replace(/\\"/g, '"')}"${locked ? ' (protected: plugins can neither replace nor hide it)' : ''}`);
  texts++;
}

const all = [...entries.values()].sort((a, b) => a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name));
const counts = all.reduce((c, e) => ((c[e.kind] = (c[e.kind] ?? 0) + 1), c), {});
writeFileSync(out, `${JSON.stringify({about: 'Everything a Glyph plugin can use or change. Built by scripts/build-reference.mjs; search it with scripts/api.mjs.', entries: all}, null, 0).replace(/\},\{/g, '},\n{')}\n`);
console.log(`${out}: ${all.length} entries`, counts);
if (!texts) console.warn('build-reference: no texts read from en.toml');
