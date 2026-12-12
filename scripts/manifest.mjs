// The rules every glyph-plugin.json must follow. They mirror
// Manifest::validate in the app (glyph-core/src/plugins.rs) and the page on
// glyph.my/plugins, so a manifest this accepts is one Glyph installs.
// Used by build-index.mjs (the index CI) and validate.mjs (plugin makers).

export const MANIFEST = 'glyph-plugin.json';
/** Highest manifest schema: 1 themes, 2 extensions, 3 plugins and bundles. */
export const SCHEMA = 3;
/** Brightest channel a theme's base may have: text is drawn light on it. */
export const MAX_BASE_CHANNEL = 0x24;
/** Placeholder id of glyphmusic/plugin-template; never a real plugin. */
export const TEMPLATE_ID = 'change-me';
/** Plugin kinds this version of the rules knows. */
export const KINDS = ['theme', 'extension', 'plugin', 'bundle'];
/** Permissions plugin code can ask for. */
export const PERMISSIONS = ['playback', 'library', 'search', 'settings', 'network', 'audio', 'lyrics_provider', 'songs', 'downloads'];
/** Places where a plugin's code shows its own HTML in a locked box (`slots`, glyph-core/src/plugins/slots.rs). */
const SHELL_SLOTS = ['shell.top', 'shell.bottom', 'queue', 'list', 'artist'];
export const SLOT_PLACES = ['home.top', 'home.bottom', ...SHELL_SLOTS, 'sidebar', 'player', 'now_playing', 'search', 'library', 'page', 'settings'];
/** Most slots one plugin may have, and the most HTML one slot shows (`ui.slot`). */
export const MAX_SLOTS = 8;
export const MAX_SLOT_HTML = 64 * 1024;
/** What slot HTML may not have (the app's check_slot_html): nothing that runs, loads, embeds, navigates or submits. */
const SLOT_BANNED = ['<script', '<iframe', '<frame', '<object', '<embed', '<applet', '<link', '<meta', '<base', '<portal', '<form', 'javascript:', 'vbscript:', '@import', 'http-equiv', 'srcdoc'];
/** Problem with HTML a plugin puts into a slot, or null. */
export function checkSlotHtml(html) {
  if (typeof html !== 'string') return 'html must be text';
  if (html.length > MAX_SLOT_HTML) return `html may have at most ${MAX_SLOT_HTML / 1024} KB`;
  const low = html.toLowerCase();
  const b = SLOT_BANNED.find(x => low.includes(x));
  if (b) return `html may not use ${b} (slots show HTML and CSS only; buttons talk to the plugin with data-action)`;
  if (html.includes('\0')) return 'html may not contain NUL characters';
  return null;
}
/** Settings pages plugins can add sections to ("own": the plugin's page). */
export const PAGES = ['own', 'playback', 'playback.content', 'playback.sources', 'audio', 'appearance', 'integrations', 'storage', 'system', 'about'];
/** Settings controls plugins can add. */
export const ITEM_TYPES = ['toggle', 'slider', 'select', 'text', 'button', 'note', 'link', 'progress'];
/** Glyph texts plugins may neither replace nor hide. */
export const PROTECTED_KEYS = ['plugins.', 'account.', 'mcp.'];
/** Largest plugin code (.wasm). */
export const MAX_CODE = 16 * 1024 * 1024;
/** Largest plugin script (.js, run by Glyph without compiling). */
export const MAX_SCRIPT = 2 * 1024 * 1024;
/** Menus a plugin can add entries to. */
export const MENUS = ['song', 'playlist', 'artist', 'album'];
/** Most plugins in one bundle. */
export const MAX_BUNDLE = 20;
/** A plugin's own icon: at most this big; a .png is square, ICON_MIN to ICON_MAX pixels. */
export const MAX_PLUGIN_ICON = 256 * 1024;
export const PLUGIN_ICON_MIN = 32, PLUGIN_ICON_MAX = 1024;
/** Parts a look can space one by one (look.spacings), and the range of the numbers. */
export const SPACING_PARTS = ['page', 'rows', 'grids', 'cards', 'sidebar', 'player', 'menus', 'dialogs', 'buttons', 'fields', 'settings'];
export const SPACING_RANGE = [0.5, 2];
/** Most commands one plugin may add. */
export const MAX_COMMANDS = 20;
/** Code written in JavaScript (`main` ends in .js) rather than WebAssembly. */
export const isScript = main => typeof main === 'string' && main.endsWith('.js');

/** A shortcut like `ctrl+shift+l` in Glyph's order, or null (glyph-core parse_shortcut). */
export function parseShortcut(s) {
  if (typeof s !== 'string') return null;
  const parts = s.split('+').map(p => p.trim().toLowerCase());
  const key = parts.pop();
  const keyOk = /^[a-z0-9]$/.test(key) || /^f([1-9]|1[0-2])$/.test(key);
  const out = [];
  for (const p of parts) {
    const m = {ctrl: 'ctrl', cmd: 'ctrl', mod: 'ctrl', alt: 'alt', option: 'alt', shift: 'shift'}[p];
    if (!m || out.includes(m)) return null;
    out.push(m);
  }
  // Shift alone would steal typing.
  if (!keyOk || !out.length || (out.length === 1 && out[0] === 'shift')) return null;
  out.sort((a, b) => ['ctrl', 'alt', 'shift'].indexOf(a) - ['ctrl', 'alt', 'shift'].indexOf(b));
  return `${out.join('+')}+${key}`;
}
/** Fonts a look can pick (system fonts); `font` and `mono` can also be a font file in the repo. */
export const FONTS = ['inter', 'system', 'rounded', 'serif', 'mono'];
/** Font files a look can use as `font` / `mono`. */
export const FONT_FILES = ['woff2', 'woff', 'ttf', 'otf'];
/** The app icon: a square .png, at most this big, sides in pixels. */
export const MAX_APP_ICON = 1024 * 1024;
export const APP_ICON_MIN = 64, APP_ICON_MAX = 1024;
/** Parts a look can order and hide: home page sections, sidebar entries, phone tabs. Unknown names are allowed (newer Glyph). */
export const LAYOUT_AREAS = {
  home: ['greeting', 'cards', 'new_releases', 'mixes', 'recs', 'recent', 'community_played', 'community_liked', 'trending'],
  sidebar: ['home', 'search', 'library', 'now_playing', 'lists'],
  tabs: ['home', 'search', 'library'],
};
export const MAX_LAYOUT_PARTS = 30;
/** Where a look can put the sidebar. */
export const SIDEBAR_POSITIONS = ['left', 'right'];
/** Largest startup animation picture: rows, characters per row. */
export const MAX_SPLASH_ROWS = 40, MAX_SPLASH_COLS = 60;
/** Whether a look's `font` / `mono` names a font file. */
export const isFontFile = f => typeof f === 'string' && FONT_FILES.includes((f.split('.').pop() ?? '').toLowerCase()) && f.includes('.');
/** Background pictures per look, and the size of each. */
export const MAX_LOOK_BACKGROUNDS = 8;
export const MAX_LOOK_PICTURE = 8 * 1024 * 1024;
/** Largest style sheet of a look. */
export const MAX_CSS = 128 * 1024;
/** Files the style sheet may use with url(), and the size of each. */
export const MAX_LOOK_ASSETS = 40;
export const MAX_LOOK_ASSET = 2 * 1024 * 1024;
/** Icons a look may replace, and the size of each .svg. */
export const MAX_LOOK_ICONS = 400;
/** Allowed hover animations for `look.icon_hover`. */
export const ICON_HOVERS = ['none', 'hop', 'wiggle', 'grow', 'spin', 'turn', 'swing', 'sparkle', 'shake', 'lid', 'glow', 'ring', 'scan', 'gears'];
export const MAX_ICON = 32 * 1024;
/** All files of one look together. */
export const MAX_LOOK_TOTAL = 32 * 1024 * 1024;
const ASSET_TYPES = ['woff2', 'woff', 'ttf', 'otf', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'];
/** What a look's style sheet may not use: things that load by themselves (url() is checked apart), old script hooks, escapes. */
const CSS_BANNED = ['@import', '@namespace', '@charset', 'image-set(', 'image(', 'src(', 'element(',
  'expression(', 'javascript:', '-moz-binding', 'behavior:', '\\', '<'];

export const validId = id => typeof id === 'string' && id.length >= 2 && id.length <= 40
  && /^[a-z0-9-]+$/.test(id) && !id.startsWith('-') && !id.endsWith('-') && !id.includes('--');
export const validRepo = r => typeof r === 'string' && /^[A-Za-z0-9_.-]{1,100}\/[A-Za-z0-9_.-]{1,100}$/.test(r)
  && !r.split('/').some(s => s === '.' || s === '..');
export const validPath = p => p === '' || (typeof p === 'string' && p.length <= 200 && /^[A-Za-z0-9_.\/-]+$/.test(p)
  && p.split('/').every(s => s && s !== '.' && s !== '..'));
/** Glyph versions that first understand a part of a look. An older Glyph
 *  ignores what it doesn't know and would install the plugin without it, so
 *  a plugin using one must set `min_app` to at least that version. */
export const LOOK_SINCE = [
  ['look', '0.12.11', l => true],
  ['look.app_icon', '0.13.6', l => l.app_icon !== undefined],
  ['an own font file', '0.13.6', l => isFontFile(l.font)],
  ['look.mono', '0.13.6', l => l.mono !== undefined],
  ['look.home, look.sidebar and look.tabs', '0.13.6', l => ['home', 'sidebar', 'tabs'].some(k => l[k] !== undefined)],
  ['look.sidebar_position', '0.13.6', l => l.sidebar_position !== undefined],
  ['look.splash', '0.13.6', l => l.splash !== undefined],
  ['look.spacing and look.spacings', '0.16.0', l => l.spacing !== undefined || l.spacings !== undefined],
  ['look.shell', '0.18.1', l => l.shell !== undefined],
];
/** Extension parts and the first Glyph that knows them (min_app, like LOOK_SINCE). */
export const EXTENSION_SINCE = [
  ['a script (main ending in .js)', '0.15.4', m => isScript(m.main)],
  ['commands', '0.15.4', m => Array.isArray(m.commands) && m.commands.length > 0],
  ['page', '0.15.4', m => m.page !== undefined],
  ['playlist, artist and album menus', '0.15.4', m => Array.isArray(m.menus) && m.menus.some(e => (e?.menu ?? 'song') !== 'song')],
  ['the songs permission', '0.16.0', m => Array.isArray(m.permissions) && m.permissions.includes('songs')],
  ['page.topbar and page.icon', '0.16.0', m => isObj(m.page) && (m.page.topbar !== undefined || m.page.icon !== undefined)],
  ['the kinds "plugin" and "bundle"', '0.16.0', m => m.kind === 'plugin' || m.kind === 'bundle'],
  ['icon', '0.16.0', m => m.icon !== undefined],
  ['slots', '0.16.2', m => Array.isArray(m.slots) && m.slots.length > 0],
  ['shell, queue, list and artist slots', '0.18.1', m => Array.isArray(m.slots) && m.slots.some(s => SHELL_SLOTS.includes(s?.place))],
  ['the downloads permission', '0.16.2', m => Array.isArray(m.permissions) && m.permissions.includes('downloads')],
];

/** `a` is an older version than `b` (both like 1.2.3). */
const olderThan = (a, b) => {
  const x = a.split(/[-+]/)[0].split('.').map(Number), y = b.split('.').map(Number);
  const i = x.findIndex((v, k) => v !== y[k]);
  return i >= 0 && x[i] < y[i];
};

/** Longest `changes` text. */
export const MAX_CHANGES = 300;

/** `max_app` as [major, minor, patch, wholeLine]: a version, or a minor line (`0.14`, `0.14.x`). */
export function parseMaxApp(s) {
  if (typeof s !== 'string') return null;
  if (semver.test(s)) { const [a, b, c] = s.split(/[-+]/)[0].split('.').map(Number); return [a, b, c, false]; }
  const m = /^(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})(\.x)?$/.exec(s);
  return m ? [Number(m[1]), Number(m[2]), 0, true] : null;
}

export const semver = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?$/;
export const isHex = s => typeof s === 'string' && /^#?[0-9a-fA-F]{6}$/.test(s.trim());
export const hexValue = s => parseInt(s.trim().replace('#', ''), 16);
const chars = s => [...(s ?? '')].length;
const isObj = v => typeof v === 'object' && v !== null && !Array.isArray(v);
const validLang = c => typeof c === 'string' && /^[a-z]{2}$/.test(c);
const validKey = k => typeof k === 'string' && /^[a-z0-9_-]{1,40}$/.test(k);
const validTextKey = k => typeof k === 'string' && /^[A-Za-z0-9._-]{1,100}$/.test(k);
const isProtected = k => PROTECTED_KEYS.some(p => k.startsWith(p));
export const validHost = h => {
  if (typeof h !== 'string') return false;
  const name = h.startsWith('*.') ? h.slice(2) : h;
  return name.length >= 3 && name.length <= 253 && name.includes('.')
    && name.split('.').every(l => /^[a-z0-9-]{1,63}$/.test(l) && !l.startsWith('-') && !l.endsWith('-'));
};

/** A text: "plain" or {"en": "...", "de": "..."}. */
const isText = t => typeof t === 'string' || (isObj(t) && Object.entries(t).every(([k, v]) => validLang(k) && typeof v === 'string'));
const textLen = t => t === undefined ? 0 : typeof t === 'string' ? chars(t) : Math.max(0, ...Object.values(t).map(chars));
const textEmpty = t => t === undefined || (typeof t === 'string' ? !t.trim() : Object.values(t).every(v => !v.trim()));

/** Problems with manifest `m`, as sentences; empty when it is valid. */
export function validate(m) {
  const err = [];
  if (!isObj(m)) return ['the file must contain one JSON object'];
  const schema = m.schema ?? 1;
  if (!Number.isInteger(schema) || schema < 1 || schema > SCHEMA) err.push('schema must be 1, 2 or 3');
  if (!validId(m.id)) err.push('id must be 2-40 characters of a-z, 0-9 and single dashes (not at the start or end)');
  if (m.id === TEMPLATE_ID) err.push(`give the plugin its own id ("${TEMPLATE_ID}" is the template's)`);
  if (typeof m.name !== 'string' || !m.name.trim() || chars(m.name) > 40) err.push('name must be 1-40 characters');
  for (const f of ['author', 'license', 'description']) {
    if (m[f] !== undefined && typeof m[f] !== 'string') err.push(`${f} must be text`);
  }
  if (chars(m.author) > 40) err.push('author may have at most 40 characters');
  if (chars(m.license) > 40) err.push('license may have at most 40 characters');
  if (chars(m.description) > 200) err.push('description may have at most 200 characters');
  if (typeof m.version !== 'string' || !semver.test(m.version)) err.push('version must be a semantic version like 1.0.0');
  if (m.min_app !== undefined && (typeof m.min_app !== 'string' || !semver.test(m.min_app))) err.push('min_app must be a semantic version like 0.7.0');
  if (m.max_app !== undefined) {
    const max = parseMaxApp(m.max_app);
    if (!max) err.push('max_app must be a version like 0.14.2, 0.14 or 0.14.x');
    else if (typeof m.min_app === 'string' && semver.test(m.min_app)) {
      const min = m.min_app.split(/[-+]/)[0].split('.').map(Number);
      const cmp = max[3] ? [min[0], min[1]] : min;
      const top = max[3] ? [max[0], max[1]] : max.slice(0, 3);
      const newer = cmp.findIndex((v, i) => v !== top[i]);
      if (newer >= 0 && cmp[newer] > top[newer]) err.push('min_app must not be newer than max_app');
    }
  }
  if (m.changes !== undefined && typeof m.changes !== 'string') err.push('changes must be text');
  else if (chars(m.changes) > MAX_CHANGES) err.push(`changes may have at most ${MAX_CHANGES} characters`);
  if (isObj(m.look)) {
    for (const [what, since, uses] of LOOK_SINCE) {
      if (uses(m.look) && (typeof m.min_app !== 'string' || !semver.test(m.min_app) || olderThan(m.min_app, since))) {
        err.push(`${what} needs Glyph ${since}: set "min_app" to "${since}" or higher`);
      }
    }
  }
  for (const [what, since, uses] of EXTENSION_SINCE) {
    if (uses(m) && (typeof m.min_app !== 'string' || !semver.test(m.min_app) || olderThan(m.min_app, since))) {
      err.push(`${what} needs Glyph ${since}: set "min_app" to "${since}" or higher`);
    }
  }
  if (m.icon !== undefined && (typeof m.icon !== 'string' || !m.icon || !validPath(m.icon) || !['png', 'webp', 'svg'].includes((m.icon.split('.').pop() ?? '').toLowerCase()))) {
    err.push('icon must be the path of a .png, .webp or .svg file in the repo');
  }
  if (m.bundle !== undefined && m.kind !== 'bundle') err.push('only a "kind": "bundle" lists other plugins in "bundle"');
  if (m.theme !== undefined) err.push(...validateTheme(m.theme));
  if (m.look !== undefined) err.push(...validateLook(m.look));
  if (!KINDS.includes(m.kind)) {
    err.push(`kind must be one of: ${KINDS.join(', ')} (got ${JSON.stringify(m.kind)})`);
  } else if (m.kind === 'theme') {
    if (m.theme === undefined) err.push('a theme plugin needs a "theme" object');
    if ((['main', 'strings', 'hide', 'settings', 'menus', 'commands', 'permissions', 'network', 'slots'].some(f => m[f] !== undefined && !(Array.isArray(m[f]) && !m[f].length)) || m.page !== undefined)) {
      err.push('a theme has colours and a look only; use "kind": "extension" for more');
    }
  } else if (m.kind === 'bundle') {
    if (schema < 3) err.push('bundles need "schema": 3');
    err.push(...validateBundle(m));
  } else if (m.kind === 'plugin') {
    if (schema < 3) err.push('"kind": "plugin" needs "schema": 3');
    err.push(...validateExtension(m));
  } else {
    if (schema < 2) err.push('extensions need "schema": 2');
    err.push(...validateExtension(m));
  }
  return err;
}

function validateTheme(t) {
  if (!isObj(t)) return ['"theme" must be an object with at least "accent"'];
  const err = [];
  if (!isHex(t.accent)) err.push('theme.accent must be a colour like #ff8a3d');
  if (t.glow !== undefined && !(Array.isArray(t.glow) && t.glow.length === 3 && t.glow.every(isHex))) {
    err.push('theme.glow must be three colours like ["#3a1206", "#ff6516", "#ffc04a"] (dark, middle, bright)');
  }
  if (t.base !== undefined) {
    if (!isHex(t.base)) err.push('theme.base must be a colour like #050302');
    else {
      const v = hexValue(t.base);
      if ([v >> 16, (v >> 8) & 0xff, v & 0xff].some(c => c > MAX_BASE_CHANNEL)) {
        err.push(`theme.base must stay near black: each channel at most #${MAX_BASE_CHANNEL.toString(16)} (got ${t.base})`);
      }
    }
  }
  return err;
}

function validateShell(s, err) {
  const options = {navigation: ['rail', 'wide', 'top'], player: ['bottom', 'inset', 'top'], mobile: ['player-first', 'tabs-first'], mix_art: ['glyph', 'track']};
  if (!isObj(s) || Object.keys(s).some(k => ![...Object.keys(options), 'transport', 'tools', 'blocks'].includes(k))
      || !Object.keys(s).some(k => k !== 'blocks' || s.blocks?.length)) {
    err.push('look.shell needs navigation, player, mobile, transport, tools or blocks');
    return;
  }
  for (const [k, choices] of Object.entries(options)) {
    if (s[k] !== undefined && !choices.includes(s[k])) err.push(`look.shell.${k} must be one of ${choices.join(', ')}`);
  }
  if (Array.isArray(s.transport?.hide) && s.transport.hide.includes('play')) err.push('look.shell.transport cannot hide play');
  if (s.blocks === undefined) return;
  if (!Array.isArray(s.blocks) || s.blocks.length > 8) { err.push('look.shell.blocks takes up to 8 blocks'); return; }
  const seen = new Set();
  for (const [i, b] of s.blocks.entries()) {
    const at = `look.shell.blocks[${i}]`;
    if (!isObj(b) || Object.keys(b).some(k => !['id', 'style', 'source', 'limit', 'title'].includes(k))) {
      err.push(`${at} needs id, style and source with optional limit and title`); continue;
    }
    if (!validKey(b.id) || b.id.length > 32 || seen.has(b.id)) err.push(`${at} needs a unique id with 1 to 32 lowercase letters, digits, _ or -`);
    seen.add(b.id);
    if (!['auto', 'mix', 'recs', 'recent', 'liked', 'trending', 'community_played', 'community_liked'].includes(b.source)) err.push(`${at} has an unknown source`);
    if (!['hero', 'rows', 'cards'].includes(b.style)) err.push(`${at} has an unknown style`);
    if (b.limit !== undefined && (!Number.isInteger(b.limit) || b.limit < 1 || b.limit > 24)) err.push(`${at}.limit must be an integer from 1 to 24`);
    if (b.title !== undefined && (!isText(b.title) || textLen(b.title) > 80)) err.push(`${at}.title must be text of at most 80 characters`);
  }
}

function validateLook(l) {
  if (!isObj(l)) return ['"look" must be an object'];
  const err = [];
  const bgs = l.backgrounds ?? [], assets = l.assets ?? [], icons = l.icons ?? {}, iconsHover = l.icons_hover ?? {}, iconHover = l.icon_hover ?? {};
  if (l.shell !== undefined) validateShell(l.shell, err);
  if (l.shell === undefined && l.font === undefined && l.mono === undefined && l.app_icon === undefined && l.home === undefined && l.sidebar === undefined && l.tabs === undefined && l.sidebar_position === undefined && l.splash === undefined && l.radius === undefined && l.spacing === undefined && l.spacings === undefined && l.css === undefined && !(Array.isArray(bgs) && bgs.length)
    && !(Array.isArray(assets) && assets.length) && !(isObj(icons) && Object.keys(icons).length) && !(isObj(iconsHover) && Object.keys(iconsHover).length) && !(isObj(iconHover) && Object.keys(iconHover).length)) {
    err.push('look: needs a font, mono, app_icon, radius, spacing, spacings, backgrounds, css, assets, icons, icons_hover, icon_hover, home, sidebar, tabs, shell, sidebar_position or splash');
  }
  const [lo, hi] = SPACING_RANGE;
  const okSpace = v => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
  if (l.spacing !== undefined && !okSpace(l.spacing)) err.push(`look.spacing must be a number from ${lo} to ${hi}`);
  if (l.spacings !== undefined) {
    if (!isObj(l.spacings)) err.push('look.spacings must be an object like {"rows": 0.8}');
    else for (const [part, v] of Object.entries(l.spacings)) {
      if (!SPACING_PARTS.includes(part)) err.push(`look.spacings: "${part}" is not a part (${SPACING_PARTS.join(', ')})`);
      else if (!okSpace(v)) err.push(`look.spacings.${part} must be a number from ${lo} to ${hi}`);
    }
  }
  if (l.sidebar_position !== undefined && !SIDEBAR_POSITIONS.includes(l.sidebar_position)) err.push('look.sidebar_position must be "left" or "right"');
  if (l.splash !== undefined) {
    const s = l.splash;
    const row = r => typeof r === 'string' && r.length <= MAX_SPLASH_COLS && /^[\x20-\x7e]*$/.test(r);
    if (!isObj(s) || Object.keys(s).some(k => !['art', 'tint', 'speed'].includes(k))) err.push('look.splash must be an object with "art", "tint" and "speed"');
    else if (!Array.isArray(s.art) || !s.art.length || s.art.length > MAX_SPLASH_ROWS || !s.art.every(row)) err.push(`look.splash.art takes 1 to ${MAX_SPLASH_ROWS} rows of at most ${MAX_SPLASH_COLS} printable ASCII characters`);
    else if (!s.art.some(r => r.trim())) err.push('look.splash.art needs at least one character');
    else if (s.tint !== undefined && (!Array.isArray(s.tint) || s.tint.length !== s.art.length || !s.tint.every(row))) err.push('look.splash.tint has one row per row of look.splash.art');
    else if (s.speed !== undefined && !(typeof s.speed === 'number' && s.speed >= 0.5 && s.speed <= 2)) err.push('look.splash.speed must be a number from 0.5 to 2');
  }
  for (const [area, spec] of [...Object.keys(LAYOUT_AREAS).map(k => [k, l[k]]), ['shell.transport', l.shell?.transport], ['shell.tools', l.shell?.tools]]) {
    if (spec === undefined) continue;
    if (!isObj(spec) || Object.keys(spec).some(k => k !== 'order' && k !== 'hide')) { err.push(`look.${area} must be an object with "order" and/or "hide"`); continue; }
    for (const key of ['order', 'hide']) {
      const list = spec[key] ?? [];
      if (!Array.isArray(list) || list.length > MAX_LAYOUT_PARTS) err.push(`look.${area}.${key} takes up to ${MAX_LAYOUT_PARTS} names`);
      else if (list.some(n => typeof n !== 'string' || !/^[a-z0-9_-]{1,40}$/.test(n))) err.push(`look.${area}.${key} names are 1-40 of a-z, 0-9, - and _`);
      else if (new Set(list).size !== list.length) err.push(`look.${area}.${key} names each only once`);
    }
  }
  const ext = f => (f.split('.').pop() ?? '').toLowerCase();
  for (const key of ['font', 'mono']) {
    const f = l[key];
    if (f !== undefined && !FONTS.includes(f) && !(isFontFile(f) && validPath(f))) {
      err.push(`look.${key} must be one of: ${FONTS.join(', ')}, or the path of a .woff2, .woff, .ttf or .otf file in the repo`);
    }
  }
  if (l.app_icon !== undefined && (typeof l.app_icon !== 'string' || !l.app_icon || !validPath(l.app_icon) || ext(l.app_icon) !== 'png')) {
    err.push('look.app_icon must be the path of a .png file in the repo');
  }
  if (l.radius !== undefined && !(typeof l.radius === 'number' && l.radius >= 0 && l.radius <= 2)) err.push('look.radius must be a number from 0 to 2');
  if (!Array.isArray(bgs) || bgs.length > MAX_LOOK_BACKGROUNDS) err.push(`look.backgrounds takes up to ${MAX_LOOK_BACKGROUNDS} pictures`);
  else for (const b of bgs) {
    if (typeof b !== 'string' || !b || !validPath(b) || !['png', 'jpg', 'jpeg', 'webp'].includes(b.split('.').pop())) err.push(`look.backgrounds: "${b}" must be the path of a .png, .jpg or .webp file in the repo`);
  }
  if (l.css !== undefined && (typeof l.css !== 'string' || !validPath(l.css) || !l.css.endsWith('.css'))) err.push('look.css must be the path of a .css file in the repo');
  if (!Array.isArray(assets) || assets.length > MAX_LOOK_ASSETS) err.push(`look.assets takes up to ${MAX_LOOK_ASSETS} files`);
  else for (const a of assets) {
    if (typeof a !== 'string' || !a || !validPath(a) || !ASSET_TYPES.includes(a.split('.').pop())) err.push(`look.assets: "${a}" must be the path of a font (.woff2, .woff, .ttf, .otf) or picture (.png, .jpg, .webp, .gif, .svg) in the repo`);
  }
  if (!isObj(icons) || Object.keys(icons).length > MAX_LOOK_ICONS) err.push(`look.icons takes up to ${MAX_LOOK_ICONS} icons`);
  else for (const [name, file] of Object.entries(icons)) {
    if (!/^[a-z0-9-]{1,40}$/.test(name)) err.push(`look.icons: "${name}" is not an icon name (a-z, 0-9 and -)`);
    if (typeof file !== 'string' || !file || !validPath(file) || ext(file) !== 'svg') err.push(`look.icons.${name} must be the path of a .svg file in the repo`);
  }
  if (!isObj(iconsHover) || Object.keys(iconsHover).length > MAX_LOOK_ICONS) err.push(`look.icons_hover takes up to ${MAX_LOOK_ICONS} icons`);
  else for (const [name, file] of Object.entries(iconsHover)) {
    if (!/^[a-z0-9-]{1,40}$/.test(name)) err.push(`look.icons_hover: "${name}" is not an icon name (a-z, 0-9 and -)`);
    if (typeof file !== 'string' || !file || !validPath(file) || ext(file) !== 'svg') err.push(`look.icons_hover.${name} must be the path of a .svg file in the repo`);
  }
  if (!isObj(iconHover) || Object.keys(iconHover).length > MAX_LOOK_ICONS) err.push(`look.icon_hover takes up to ${MAX_LOOK_ICONS} icons`);
  else for (const [name, motion] of Object.entries(iconHover)) {
    if (!/^[a-z0-9-]{1,40}$/.test(name)) err.push(`look.icon_hover: "${name}" is not an icon name (a-z, 0-9 and -)`);
    if (typeof motion !== 'string' || !ICON_HOVERS.includes(motion)) err.push(`look.icon_hover.${name} must be one of: ${ICON_HOVERS.join(', ')}`);
  }
  const fonts = [...new Set([l.font, l.mono].filter(isFontFile))];
  const jobs = [...(typeof l.css === 'string' ? [l.css] : []), ...(Array.isArray(bgs) ? bgs : []), ...(Array.isArray(assets) ? assets : []),
    ...fonts, ...(typeof l.app_icon === 'string' ? [l.app_icon] : [])];
  if (new Set(jobs).size !== jobs.length) err.push('look: each file only once (css, backgrounds, assets, font files and app_icon)');
  return err;
}

/** The files a manifest's look needs, each once. */
export function lookFiles(m) {
  const l = m?.look;
  if (!isObj(l)) return [];
  const all = [...(typeof l.css === 'string' ? [l.css] : []), ...(Array.isArray(l.backgrounds) ? l.backgrounds : []),
    ...(Array.isArray(l.assets) ? l.assets : []), ...(isObj(l.icons) ? Object.values(l.icons) : []), ...(isObj(l.icons_hover) ? Object.values(l.icons_hover) : []),
    ...[l.font, l.mono].filter(isFontFile), ...(typeof l.app_icon === 'string' ? [l.app_icon] : [])];
  return [...new Set(all.filter(f => typeof f === 'string'))].sort();
}

/** Largest size file `name` of look `l` may have, by what it is used for. */
export function lookMaxSize(l, name) {
  let max = 0;
  if (l?.css === name) max = Math.max(max, MAX_CSS);
  if ((l?.backgrounds ?? []).includes(name)) max = Math.max(max, MAX_LOOK_PICTURE);
  if ((l?.assets ?? []).includes(name)) max = Math.max(max, MAX_LOOK_ASSET);
  if (Object.values(l?.icons ?? {}).includes(name) || Object.values(l?.icons_hover ?? {}).includes(name)) max = Math.max(max, MAX_ICON);
  if ([l?.font, l?.mono].filter(isFontFile).includes(name)) max = Math.max(max, MAX_LOOK_ASSET);
  if (l?.app_icon === name) max = Math.max(max, MAX_APP_ICON);
  return max;
}

/** Where a style sheet uses url(...): [{start, end, addr}], or a problem as text. */
export function cssUrls(css) {
  const low = css.toLowerCase();
  const out = [];
  let from = 0;
  for (;;) {
    const start = low.indexOf('url(', from);
    if (start < 0) return out;
    let i = start + 4;
    while (i < css.length && /\s/.test(css[i])) i++;
    let addr;
    if (css[i] === '"' || css[i] === "'") {
      const end = css.indexOf(css[i], i + 1);
      if (end < 0) return 'the style sheet has an unclosed url(';
      addr = css.slice(i + 1, end).trim();
      i = end + 1;
    } else {
      const end = css.indexOf(')', i);
      if (end < 0) return 'the style sheet has an unclosed url(';
      addr = css.slice(i, end).trim();
      i = end;
    }
    while (i < css.length && /\s/.test(css[i])) i++;
    if (css[i] !== ')') return 'the style sheet has an unclosed url(';
    out.push({start, end: i + 1, addr});
    from = i + 1;
  }
}

/** Problem with a look's style sheet, or null: small, url() only for `assets`, nothing else that loads, braces balanced. */
export function checkCss(css, assets = []) {
  if (new TextEncoder().encode(css).length > MAX_CSS) return `the style sheet is larger than ${MAX_CSS / 1024} KB`;
  const low = css.toLowerCase();
  const banned = CSS_BANNED.find(b => low.includes(b));
  if (banned) return `the style sheet may not use ${banned}`;
  const urls = cssUrls(css);
  if (typeof urls === 'string') return urls;
  const stray = urls.find(u => !assets.includes(u.addr));
  if (stray) return `url(${stray.addr}) must be one of the look's assets`;
  let depth = 0;
  for (let i = 0; i < css.length;) {
    const c = css[i];
    if (c === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      if (end < 0) return 'the style sheet has an unclosed comment';
      i = end + 2;
    } else if (c === '"' || c === "'") {
      const end = css.indexOf(c, i + 1);
      if (end < 0 || css.slice(i + 1, end).includes('\n')) return 'the style sheet has an unclosed string';
      i = end + 1;
    } else {
      if (c === '{') depth++;
      else if (c === '}' && --depth < 0) return 'the style sheet has a } without a {';
      i++;
    }
  }
  return depth ? 'the style sheet has a { without a }' : null;
}

/** Problem with file `name` of look `l`, or null. */
export function checkLookFile(l, name, bytes) {
  const max = lookMaxSize(l, name);
  if (bytes.length > max) return `${name}: at most ${Math.floor(max / 1024)} KB`;
  const ext = (name.split('.').pop() ?? '').toLowerCase();
  const b = bytes;
  const starts = sig => sig.every((x, i) => b[i] === (typeof x === 'string' ? x.charCodeAt(0) : x));
  const text = () => { try { return new TextDecoder('utf-8', {fatal: true}).decode(bytes); } catch { return null; } };
  if (ext === 'css') {
    const css = text();
    if (css === null) return `${name}: the style sheet is not UTF-8 text`;
    const p = checkCss(css, l?.assets ?? []);
    return p && `${name}: ${p}`;
  }
  if (ext === 'png' && l?.app_icon === name) {
    if (!starts([0x89, 'P', 'N', 'G', 13, 10, 26, 10]) || b.length < 24 || String.fromCharCode(...b.slice(12, 16)) !== 'IHDR') return `${name}: the app icon is not a PNG file`;
    const side = i => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
    const w = side(16), h = side(20);
    if (w !== h || w < APP_ICON_MIN || w > APP_ICON_MAX) return `${name}: the app icon must be square, ${APP_ICON_MIN} to ${APP_ICON_MAX} pixels (it is ${w} x ${h})`;
    return null;
  }
  const ok = {
    png: () => starts([0x89, 'P', 'N', 'G']), jpg: () => starts([0xff, 0xd8, 0xff]), jpeg: () => starts([0xff, 0xd8, 0xff]),
    webp: () => starts(['R', 'I', 'F', 'F']) && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50,
    gif: () => starts(['G', 'I', 'F', '8']), svg: () => (text() ?? '').includes('<svg'),
    woff2: () => starts(['w', 'O', 'F', '2']), woff: () => starts(['w', 'O', 'F', 'F']),
    ttf: () => starts([0, 1, 0, 0]) || starts(['t', 'r', 'u', 'e']), otf: () => starts(['O', 'T', 'T', 'O']),
  }[ext];
  return ok?.() ? null : `${name}: not a ${ext} file`;
}

function validateExtension(m) {
  const err = [];
  const perms = m.permissions ?? [], network = m.network ?? [], strings = m.strings ?? {}, hide = m.hide ?? [];
  const settings = m.settings ?? [], menus = m.menus ?? [], commands = m.commands ?? [];
  if (m.theme === undefined && m.look === undefined && m.main === undefined && !Object.keys(strings).length && !hide.length) {
    err.push('an extension needs code ("main"), "strings", "hide", a "theme" or a "look"');
  }
  if (m.main !== undefined) {
    if (typeof m.main !== 'string' || !m.main || !validPath(m.main) || !(m.main.endsWith('.wasm') || m.main.endsWith('.js'))) err.push('main must be the path of a .wasm or .js file in the repo');
  } else if ((settings.length && m.look === undefined) || menus.length || commands.length || m.page !== undefined || perms.length || (Array.isArray(m.slots) && m.slots.length)) {
    err.push('menus, commands, a page, slots and permissions need code ("main"); settings need code or a "look"');
  }
  if (!Array.isArray(perms) || perms.some(p => !PERMISSIONS.includes(p))) err.push(`permissions are a list of: ${PERMISSIONS.join(', ')}`);
  if (!Array.isArray(network) || network.length > 20 || network.some(h => !validHost(h))) err.push('network takes up to 20 host names like api.example.com or *.example.com');
  const wantsNet = Array.isArray(perms) && perms.includes('network');
  if (wantsNet !== (Array.isArray(network) && network.length > 0)) err.push('the network permission and the "network" hosts go together');
  // Texts
  if (!isObj(strings)) err.push('strings must be an object of languages ({"en": {...}})');
  else {
    for (const [lang, texts] of Object.entries(strings)) {
      if (!validLang(lang)) { err.push(`strings: "${lang}" is not a two-letter language code`); continue; }
      if (!isObj(texts)) { err.push(`strings.${lang} must be an object of texts`); continue; }
      if (Object.keys(texts).length > 2000) err.push('strings: at most 2000 texts per language');
      for (const [k, v] of Object.entries(texts)) {
        if (!validTextKey(k)) err.push(`strings: "${k}" is not a valid text key`);
        else if (!k.startsWith(`${m.id}.`) && isProtected(k)) err.push(`strings: "${k}" can't be replaced (plugin warnings, account and assistant texts stay Glyph's)`);
        if (typeof v !== 'string' || chars(v) > 500) err.push(`strings: "${k}" must be text of at most 500 characters`);
        // English is the fallback for every other language, so own texts need it.
        if (k.startsWith(`${m.id}.`) && !(isObj(strings.en) && Object.hasOwn(strings.en, k))) err.push(`strings: "${k}" needs an English text ("en"), used when a language has none`);
      }
    }
  }
  if (!Array.isArray(hide) || hide.length > 200) err.push('hide takes up to 200 row keys');
  else for (const k of hide) if (!validTextKey(k) || isProtected(k)) err.push(`hide: "${k}" can't be hidden`);
  // Settings
  if (!Array.isArray(settings) || settings.length > 20) err.push('settings: at most 20 sections');
  else {
    const sids = new Set(), iids = new Set();
    for (const s of settings) {
      if (!isObj(s)) { err.push('settings: each section is an object'); continue; }
      if (!validKey(s.id) || sids.has(s.id)) err.push(`settings: section id "${s.id}" must be unique, 1-40 of a-z, 0-9, _ and -`);
      sids.add(s.id);
      const page = s.page ?? 'own';
      if (!PAGES.includes(page)) err.push(`settings.${s.id}: page must be one of ${PAGES.join(', ')}`);
      if (s.after !== undefined && !validTextKey(s.after)) err.push(`settings.${s.id}: "after" must be a row's label key`);
      if (s.title !== undefined && (!isText(s.title) || textLen(s.title) > 60)) err.push(`settings.${s.id}: title must be text of at most 60 characters`);
      if (!Array.isArray(s.items) || !s.items.length || s.items.length > 40) { err.push(`settings.${s.id}: needs 1-40 items`); continue; }
      for (const i of s.items) {
        if (!isObj(i)) { err.push(`settings.${s.id}: each item is an object`); continue; }
        if (iids.has(i.id)) err.push(`settings: item id "${i.id}" is used twice (ids are unique across all sections)`);
        iids.add(i.id);
        err.push(...validateItem(s.id, i));
        if (i.secret && page !== 'own') err.push('credentials must be on the plugin own page');
        if (i.secret && (!isObj(i.credential) || !validHost(i.credential.host) || i.credential.host.startsWith('*.')
          || !wantsNet || !Array.isArray(network) || !network.some(h => h === i.credential.host || h.startsWith('*.') && (i.credential.host === h.slice(2) || i.credential.host.endsWith('.' + h.slice(2)))))) err.push('credential needs an exact declared network host');
      }
    }
  }
  if (!Array.isArray(menus) || menus.length > 10) err.push('menus: at most 10 entries');
  else {
    const mids = new Set();
    for (const e of menus) {
      if (!isObj(e) || !validKey(e.id) || mids.has(e.id)) { err.push(`menus: id "${e?.id}" must be unique, 1-40 of a-z, 0-9, _ and -`); continue; }
      mids.add(e.id);
      if (!MENUS.includes(e.menu ?? 'song')) err.push(`menus.${e.id}: menu must be one of ${MENUS.join(', ')}`);
      if (!isText(e.label) || textEmpty(e.label) || textLen(e.label) > 40) err.push(`menus.${e.id}: needs a label of 1-40 characters`);
    }
  }
  // Commands (quick search, optional shortcut)
  if (!Array.isArray(commands) || commands.length > MAX_COMMANDS) err.push(`commands: at most ${MAX_COMMANDS}`);
  else {
    const cids = new Set(), keys = new Set();
    for (const c of commands) {
      if (!isObj(c) || !validKey(c.id) || cids.has(c.id)) { err.push(`commands: id "${c?.id}" must be unique, 1-40 of a-z, 0-9, _ and -`); continue; }
      cids.add(c.id);
      const extra = Object.keys(c).filter(k => !['id', 'label', 'shortcut'].includes(k));
      if (extra.length) err.push(`commands.${c.id}: unknown field ${extra[0]}`);
      if (!isText(c.label) || textEmpty(c.label) || textLen(c.label) > 60) err.push(`commands.${c.id}: needs a label of 1-60 characters`);
      if (c.shortcut !== undefined && c.shortcut !== '') {
        const k = parseShortcut(c.shortcut);
        if (!k) err.push(`commands.${c.id}: shortcut must be like ctrl+shift+l (ctrl, alt or shift, then a-z, 0-9 or f1-f12)`);
        else if (keys.has(k)) err.push(`commands: the shortcut ${k} is used twice`);
        else keys.add(k);
      }
    }
  }
  // Own page in the sidebar
  if (m.page !== undefined && (!isObj(m.page) || !isText(m.page.title) || textEmpty(m.page.title) || textLen(m.page.title) > 30)) {
    err.push('page: needs a title of 1-30 characters');
  } else if (isObj(m.page)) {
    if (m.page.topbar !== undefined && typeof m.page.topbar !== 'boolean') err.push('page.topbar must be true or false');
    if (m.page.icon !== undefined && (typeof m.page.icon !== 'string' || (m.page.icon !== '' && !/^[a-z0-9-]{1,40}$/.test(m.page.icon)))) {
      err.push('page.icon must be an icon name like "radio"');
    }
  }
  // Slots: own HTML in fixed places, each in a locked box
  if (m.slots !== undefined) {
    if (!Array.isArray(m.slots) || m.slots.length > MAX_SLOTS) err.push(`slots: a list of at most ${MAX_SLOTS}`);
    else {
      const ids = new Set(), places = new Set();
      for (const s of m.slots) {
        if (!isObj(s) || !validKey(s.id)) { err.push(`slots: id "${s?.id}" must be 1-40 of a-z, 0-9, _ and -`); continue; }
        const extra = Object.keys(s).filter(k => !['id', 'place', 'title'].includes(k));
        if (extra.length) err.push(`slots.${s.id}: unknown field ${extra[0]}`);
        if (ids.has(s.id)) err.push(`slots: id "${s.id}" is used twice`);
        ids.add(s.id);
        if (!SLOT_PLACES.includes(s.place)) err.push(`slots.${s.id}: place must be one of ${SLOT_PLACES.join(', ')}`);
        else if (places.has(s.place)) err.push(`slots: one slot per place ("${s.place}" is used twice)`);
        places.add(s.place);
        if (s.place === 'page' && m.page === undefined) err.push(`slots.${s.id}: is on the plugin's page, which needs a "page"`);
        if (s.title !== undefined && (!isText(s.title) || textLen(s.title) > 40)) err.push(`slots.${s.id}: title must be text of at most 40 characters`);
      }
    }
  }
  return err;
}

/** A bundle only lists other plugins (by id, optional repo); the plugins hold everything else. */
function validateBundle(m) {
  const err = [];
  const nonEmpty = f => m[f] !== undefined && !(Array.isArray(m[f]) && !m[f].length) && !(isObj(m[f]) && !Object.keys(m[f]).length);
  if (['main', 'theme', 'look', 'strings', 'hide', 'settings', 'menus', 'commands', 'page', 'slots', 'permissions', 'network'].some(nonEmpty)) {
    err.push('a bundle only lists plugins ("bundle"); put colours, a look or code in one of them');
  }
  const list = m.bundle;
  if (!Array.isArray(list) || !list.length || list.length > MAX_BUNDLE) { err.push(`a bundle lists 1 to ${MAX_BUNDLE} plugins`); return err; }
  list.forEach((b, i) => {
    if (!isObj(b) || Object.keys(b).some(k => k !== 'id' && k !== 'repo')) err.push('bundle: each entry is { "id", "repo" } (repo is optional)');
    else if (!validId(b.id) || b.id === m.id || b.id === TEMPLATE_ID) err.push("bundle: each id is another plugin's id (2-40 of a-z, 0-9 and single dashes)");
    else if (list.slice(0, i).some(o => o?.id === b.id)) err.push('bundle: each plugin only once');
    else if (b.repo !== undefined && b.repo !== '' && !validRepo(b.repo)) err.push('bundle: repo must be like owner/name');
  });
  return err;
}

/** Problem with the plugin's own icon file `name` (path `m.icon`), or null. */
export function checkPluginIcon(name, bytes) {
  if (bytes.length > MAX_PLUGIN_ICON) return `${name}: the icon is at most ${MAX_PLUGIN_ICON / 1024} KB`;
  const ext = (name.split('.').pop() ?? '').toLowerCase();
  const b = bytes;
  if (ext === 'png') {
    if (b.length < 24 || [0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10].some((x, i) => b[i] !== x) || String.fromCharCode(...b.slice(12, 16)) !== 'IHDR') return `${name}: the icon is not a PNG file`;
    const side = i => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
    const w = side(16), h = side(20);
    if (w !== h || w < PLUGIN_ICON_MIN || w > PLUGIN_ICON_MAX) return `${name}: the icon must be square, ${PLUGIN_ICON_MIN} to ${PLUGIN_ICON_MAX} pixels (it is ${w} x ${h})`;
    return null;
  }
  if (ext === 'webp') return b.length > 12 && String.fromCharCode(...b.slice(0, 4)) === 'RIFF' && String.fromCharCode(...b.slice(8, 12)) === 'WEBP' ? null : `${name}: the icon is not a WebP file`;
  if (ext === 'svg') {
    let t;
    try { t = new TextDecoder('utf-8', {fatal: true}).decode(bytes); } catch { return `${name}: the icon is not UTF-8 text`; }
    if (!t.includes('<svg')) return `${name}: the icon is not an SVG file`;
    return /<script/i.test(t) ? `${name}: an SVG icon may not have a <script>` : null;
  }
  return `${name}: the icon must be a .png, .webp or .svg file`;
}

function validateItem(section, i) {
  const at = `settings.${section}.${i.id}`;
  const err = [];
  if (!validKey(i.id)) err.push(`${at}: id must be 1-40 of a-z, 0-9, _ and -`);
  if (!ITEM_TYPES.includes(i.type)) return [...err, `${at}: type must be one of ${ITEM_TYPES.join(', ')}`];
  for (const [f, max] of [['label', 60], ['desc', 300], ['placeholder', 60], ['caption', 40]]) {
    if (i[f] !== undefined && (!isText(i[f]) || textLen(i[f]) > max)) err.push(`${at}: ${f} must be text of at most ${max} characters`);
  }
  if (i.type !== 'note' && textEmpty(i.label)) err.push(`${at}: needs a label`);
  const d = i.default;
  if (i.secret !== undefined && typeof i.secret !== 'boolean') err.push(`${at}: secret must be a boolean`);
  if (i.required !== undefined && typeof i.required !== 'boolean') err.push(`${at}: required must be a boolean`);
  if ((i.secret || i.required) && (i.type !== 'text' || !i.secret || d !== undefined)) err.push(`${at}: credentials must be secret text rows without defaults; required needs secret`);
  if (!!i.secret !== (i.credential !== undefined)) err.push(`${at}: secret fields require a credential destination`);
  if (i.credential !== undefined) {
    const c = i.credential;
    if (!isObj(c) || Object.keys(c).some(k => !['host','path','location','name'].includes(k))
      || !['query','headers'].includes(c.location) || typeof c.name !== 'string'
      || !/^[A-Za-z0-9_-]{1,100}$/.test(c.name)) err.push(`${at}: invalid credential field binding`);
    try {
      const url = new URL(`https://${c.host}${c.path}`);
      if (typeof c.path !== 'string' || !c.path.startsWith('/') || c.path.length > 200 || url.hostname !== c.host
        || url.pathname !== c.path || url.search || url.hash) throw new Error();
    } catch { err.push(`${at}: credential path must be exact, without query or fragment`); }
  }
  switch (i.type) {
    case 'toggle':
      if (d !== undefined && typeof d !== 'boolean') err.push(`${at}: default must be true or false`);
      break;
    case 'slider': {
      const min = i.min ?? 0, max = i.max ?? 100;
      if (typeof min !== 'number' || typeof max !== 'number' || !(min < max) || (i.step !== undefined && !(typeof i.step === 'number' && i.step > 0))) err.push(`${at}: needs min < max and a positive step`);
      if (d !== undefined && (typeof d !== 'number' || d < min || d > max)) err.push(`${at}: default must be a number between min and max`);
      if (chars(i.unit) > 8) err.push(`${at}: unit may have 8 characters`);
      break;
    }
    case 'select': {
      const o = i.options;
      if (!Array.isArray(o) || !o.length || o.length > 50 || o.some(x => !isObj(x) || typeof x.value !== 'string' || !x.value || x.value.length > 60 || !isText(x.label) || textEmpty(x.label) || textLen(x.label) > 60)) {
        err.push(`${at}: needs 1-50 options, each with a value and a label`);
      } else if (d !== undefined && !o.some(x => x.value === d)) err.push(`${at}: default must be one of the option values`);
      break;
    }
    case 'text':
      if (d !== undefined && (typeof d !== 'string' || chars(d) > 500)) err.push(`${at}: default must be text (500 characters at most)`);
      break;
    case 'link':
      if (typeof i.url !== 'string' || !i.url.startsWith('https://') || i.url.length > 500) err.push(`${at}: needs an https url`);
      break;
  }
  return err;
}

/** Checks the code at `main`: a WebAssembly module, or a script (.js) of plain text. */
export function checkCode(bytes, main = '') {
  if (isScript(main)) {
    if (bytes.length > MAX_SCRIPT) return `the script is larger than ${MAX_SCRIPT / 1024 / 1024} MiB`;
    let text;
    try { text = new TextDecoder('utf-8', {fatal: true}).decode(bytes); } catch { return 'the script is not UTF-8 text'; }
    if (text.includes('\0')) return 'the script is not plain text';
    return null;
  }
  if (bytes.length > MAX_CODE) return `the code is larger than ${MAX_CODE / 1024 / 1024} MiB`;
  if (!(bytes[0] === 0 && bytes[1] === 0x61 && bytes[2] === 0x73 && bytes[3] === 0x6d)) return 'the code is not a WebAssembly module (it must start with \\0asm)';
  return null;
}
