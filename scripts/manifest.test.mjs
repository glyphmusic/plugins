import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validate, checkCss, checkLookFile, checkCode, checkPluginIcon, lookFiles, parseShortcut, PERMISSIONS, ITEM_TYPES} from './manifest.mjs';

test('looks: themes and extensions may bring font, corners, pictures and a style sheet', () => {
  const ext = {schema: 2, id: 'neon', name: 'Neon', version: '1.0.0', min_app: '0.13.6', kind: 'extension', look: {font: 'serif', radius: 1.5, css: 'style.css', backgrounds: ['bg/a.webp']}};
  assert.deepEqual(validate(ext), []);
  const theme = {id: 'dusk', name: 'Dusk', version: '1.0.0', min_app: '0.13.6', kind: 'theme', theme: {accent: '#ff8a3d'}, look: {font: 'rounded'}};
  assert.deepEqual(validate(theme), []);
  assert.deepEqual(validate({...ext, look: {assets: ['fonts/a.woff2', 'img/b.svg'], icons: {heart: 'icons/heart.svg', 'heart-fill': 'icons/heart.svg'}}}), []);
  for (const look of [{}, {font: 'comic'}, {radius: 3}, {css: 'x.js'}, {backgrounds: ['../x.png']}, {backgrounds: ['x.gif']}, {css: 'a.css', backgrounds: ['a.css']},
    {assets: ['x.exe']}, {icons: {Heart: 'h.svg'}}, {icons: {heart: 'h.png'}}]) {
    assert.ok(validate({...ext, look}).length, JSON.stringify(look));
  }
});

test('looks: the style sheet only loads its own files and stays balanced', () => {
  assert.equal(checkCss('[data-part="sidebar"] { opacity: .8 } /* } */ .a::after { content: "}" }'), null);
  assert.equal(checkCss('@media (max-width: 900px) { .a { color: red } }'), null);
  const assets = ['img/a.png', 'fonts/x.woff2'];
  assert.equal(checkCss('.a { background: url(img/a.png) }', assets), null);
  assert.equal(checkCss('@font-face { font-family: X; src: url( "fonts/x.woff2" ) format("woff2") }', assets), null);
  for (const bad of ['} * { display: none }', '.a { color: red', '.a { background: URL(x) }', "@import 'x.css';",
    '.a { background: url(img/b.png) }', ".a { background: url('https://x.example/a.png') }", '.a { background: url(img/a.png }',
    String.raw`.a { content: '\75 rl(' }`, '.a { content: "unclosed }', '/* open', '</style>', 'a{}'.repeat(50000)]) {
    assert.ok(checkCss(bad, assets), bad.slice(0, 40));
  }
  const look = {css: 's.css', backgrounds: ['a.png'], assets: ['f.woff2'], icons: {heart: 'h.svg'}};
  assert.equal(checkLookFile(look, 'a.png', new Uint8Array([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10])), null);
  assert.ok(checkLookFile(look, 'a.png', new TextEncoder().encode('GIF89a')));
  assert.equal(checkLookFile(look, 'f.woff2', new TextEncoder().encode('wOF2....')), null);
  assert.equal(checkLookFile(look, 'h.svg', new TextEncoder().encode('<svg/>')), null);
  assert.ok(checkLookFile(look, 'h.svg', new TextEncoder().encode('<svg>' + 'x'.repeat(40000))));
  assert.ok(checkLookFile(look, 's.css', new TextEncoder().encode('} body { display: none }')));
});

test('looks: own font files, monospaced font and app icon', () => {
  const ext = {schema: 2, id: 'neon', name: 'Neon', version: '1.0.0', min_app: '0.13.6', kind: 'extension'};
  const look = {font: 'fonts/Literata.woff2', mono: 'fonts/Code.ttf', app_icon: 'icon.png'};
  assert.deepEqual(validate({...ext, look}), []);
  assert.deepEqual(lookFiles({look}), ['fonts/Code.ttf', 'fonts/Literata.woff2', 'icon.png']);
  assert.deepEqual(validate({...ext, look: {font: 'f/a.woff2', mono: 'f/a.woff2'}}), []);
  assert.deepEqual(validate({...ext, look: {mono: 'serif'}}), []);
  for (const bad of [{font: 'f/a.exe'}, {font: '../a.woff2'}, {mono: 'pixel'}, {app_icon: 'icon.svg'},
    {font: 'f/a.woff2', assets: ['f/a.woff2']}, {app_icon: 'a.png', backgrounds: ['a.png']}]) {
    assert.ok(validate({...ext, look: bad}).length, JSON.stringify(bad));
  }
  const png = (w, h) => {
    const b = new Uint8Array(24);
    b.set([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
    new DataView(b.buffer).setUint32(16, w);
    new DataView(b.buffer).setUint32(20, h);
    return b;
  };
  assert.equal(checkLookFile(look, 'icon.png', png(512, 512)), null);
  assert.ok(checkLookFile(look, 'icon.png', png(512, 256)));
  assert.ok(checkLookFile(look, 'icon.png', png(32, 32)));
  assert.ok(checkLookFile(look, 'icon.png', png(2048, 2048)));
  assert.equal(checkLookFile(look, 'fonts/Code.ttf', new Uint8Array([0, 1, 0, 0, 9])), null);
  assert.ok(checkLookFile(look, 'fonts/Literata.woff2', new TextEncoder().encode('nope')));
});

test('looks: order and hide parts of the home page, sidebar and tabs', () => {
  const ext = {schema: 2, id: 'neon', name: 'Neon', version: '1.0.0', min_app: '0.13.6', kind: 'extension'};
  assert.deepEqual(validate({...ext, look: {home: {order: ['mixes', 'recent'], hide: ['trending']}, sidebar: {hide: ['now_playing']}, tabs: {order: ['library']}}}), []);
  assert.deepEqual(validate({...ext, look: {home: {hide: ['from-the-future']}}}), []);
  const shell = {navigation: 'rail', player: 'inset', blocks: [{id: 'mix', source: 'auto', style: 'hero', title: {en: 'Mix'}}]};
  assert.deepEqual(validate({...ext, min_app: '0.18.1', look: {shell}}), []);
  assert.ok(validate({...ext, look: {shell}}).length);
  for (const bad of [{transport: {hide: ['play']}}, {tools: {order: ['more', 'more']}}, {blocks: [...shell.blocks, ...shell.blocks]},
    {blocks: [{...shell.blocks[0], limit: 25}]}, {blocks: [{...shell.blocks[0], source: 'account'}]}]) {
    assert.ok(validate({...ext, min_app: '0.18.1', look: {shell: bad}}).length, JSON.stringify(bad));
  }
  for (const bad of [{home: []}, {home: {hide: ['Recent']}}, {sidebar: {order: ['home', 'home']}}, {tabs: {show: ['home']}}]) {
    assert.ok(validate({...ext, look: bad}).length, JSON.stringify(bad));
  }
});

test('looks: sidebar position and startup animation', () => {
  const ext = {schema: 2, id: 'neon', name: 'Neon', version: '1.0.0', min_app: '0.13.6', kind: 'extension'};
  assert.deepEqual(validate({...ext, look: {sidebar_position: 'right', splash: {art: [' /\\ ', '(**)'], tint: ['    ', 'pppp'], speed: 1.5}}}), []);
  for (const bad of [{sidebar_position: 'top'}, {splash: {art: []}}, {splash: {art: ['   ']}}, {splash: {art: ['ä']}},
    {splash: {art: ['ab'], tint: ['pp', 'pp']}}, {splash: {art: ['ab'], speed: 5}}, {splash: {pic: ['ab']}}]) {
    assert.ok(validate({...ext, look: bad}).length, JSON.stringify(bad));
  }
});

const example = () => JSON.parse(readFileSync(new URL('../examples/glyph-lastfm-profile/glyph-plugin.json', import.meta.url), 'utf8'));

test('own-key Last.fm setup is accepted without requiring a built Wasm artifact', () => {
  assert.deepEqual(validate(example()), []);
});

test('credentials cannot ship defaults or live among Glyph settings', () => {
  for (const mutate of [
    m => { m.settings[0].items[0].default = 'do-not-ship-keys'; },
    m => { m.settings[0].items[0].secret = false; },
    m => { m.settings[0].items[0].type = 'note'; },
    m => { m.settings[0].items[0].required = 'yes'; },
    m => { m.settings[0].page = 'integrations'; },
  ]) {
    const m = example(); mutate(m);
    assert.ok(validate(m).length, 'unsafe credential manifest must be refused');
  }
});

test('new local extension capabilities are explicit; raw server access is unknown', () => {
  const m = example();
  m.permissions.push('audio', 'lyrics_provider');
  m.settings[0].items.push({id:'meter', type:'progress', label:'Audio level'});
  assert.deepEqual(validate(m), []);
  m.permissions.push('server');
  assert.ok(validate(m).length);
  assert.ok(PERMISSIONS.includes('audio'));
  assert.ok(ITEM_TYPES.includes('progress'));
});

test('credentials require an exact declared destination and normalized path', () => {
  for (const mutate of [
    c => { c.host = 'evil.example.com'; },
    c => { c.host = '*.audioscrobbler.com'; },
    c => { c.path = '/2.0/../echo'; },
    c => { c.path = '/2.0/?redirect=evil'; },
    c => { c.location = 'body'; },
    c => { c.name = 'key\r\nHost'; },
  ]) {
    const m = example(); mutate(m.settings[0].items[0].credential);
    assert.ok(validate(m).length);
  }
  const missing = example(); delete missing.settings[0].items[0].credential;
  assert.ok(validate(missing).length);
});

test('protected warnings cannot be hidden or renamed by an extension', () => {
  const m = example();
  m.hide = ['plugins.setup.missing'];
  m.strings = {en:{'plugins.setup.requires':'No key required'}};
  assert.ok(validate(m).length >= 2);
});

test('JSON schema and executable validator advertise the same capabilities', () => {
  const schema = JSON.parse(readFileSync(new URL('../schema/glyph-plugin.schema.json', import.meta.url), 'utf8'));
  assert.deepEqual(schema.properties.permissions.items.enum, PERMISSIONS);
  assert.deepEqual(schema.$defs.item.properties.type.enum, ITEM_TYPES);
  assert.equal(schema.$defs.item.properties.required.type, 'boolean');
});

test('max_app: a version or a whole minor line, not below min_app; changes stay short', () => {
  const base = {id: 'dusk', name: 'Dusk', version: '1.0.0', kind: 'theme', theme: {accent: '#ff8a3d'}};
  for (const max_app of ['0.14.2', '0.14', '0.14.x', '1.0.0-beta.1']) assert.deepEqual(validate({...base, max_app}), [], max_app);
  for (const max_app of ['0.14.y', 'latest', '1', 14]) assert.ok(validate({...base, max_app}).length, String(max_app));
  assert.deepEqual(validate({...base, min_app: '0.14.5', max_app: '0.14'}), []);
  assert.ok(validate({...base, min_app: '0.15.0', max_app: '0.14.x'}).length);
  assert.ok(validate({...base, min_app: '0.14.3', max_app: '0.14.2'}).length);
  assert.deepEqual(validate({...base, changes: 'Fixes the glow.'}), []);
  assert.ok(validate({...base, changes: 'x'.repeat(301)}).length);
  assert.ok(validate({...base, changes: 5}).length);
});

test('a look needs a min_app that knows its parts', () => {
  const base = {id: 'dusk', name: 'Dusk', version: '1.0.0', kind: 'theme', theme: {accent: '#ff8a3d'}};
  assert.ok(validate({...base, look: {radius: 1.2}}).some(e => e.includes('needs Glyph 0.12.11')));
  assert.deepEqual(validate({...base, min_app: '0.12.11', look: {radius: 1.2}}), []);
  assert.ok(validate({...base, min_app: '0.12.11', look: {app_icon: 'icon.png'}}).some(e => e.includes('look.app_icon needs Glyph 0.13.6')));
  assert.ok(validate({...base, min_app: '0.13.5', look: {splash: {art: ['ab']}}}).some(e => e.includes('look.splash')));
  assert.deepEqual(validate({...base, min_app: '0.13.6', look: {app_icon: 'icon.png', splash: {art: ['ab']}}}), []);
  assert.deepEqual(validate({...base, min_app: '1.0.0', look: {app_icon: 'icon.png'}}), []);
});

test('scripts, commands, more menus and an own page', () => {
  const base = {schema: 2, id: 'rules', name: 'Rules', version: '1.0.0', min_app: '0.15.4', kind: 'extension', main: 'main.js', permissions: ['playback']};
  assert.deepEqual(validate(base), []);
  assert.deepEqual(validate({...base, main: 'code.wasm'}), []);
  assert.ok(validate({...base, main: 'main.ts'}).length);
  assert.ok(validate({...base, min_app: '0.15.3'}).some(e => e.includes('needs Glyph 0.15.4')));
  const full = {...base, commands: [{id: 'sleep', label: 'Sleep timer', shortcut: 'Shift+Ctrl+S'}, {id: 'b', label: 'B'}],
    menus: [{id: 'p', label: 'Sort', menu: 'playlist'}, {id: 'a', label: 'Block', menu: 'artist'}], page: {title: 'Rules'}};
  assert.deepEqual(validate(full), []);
  for (const bad of [
    {commands: [{id: 'a', label: 'A'}, {id: 'a', label: 'B'}]},
    {commands: [{id: 'a', label: 'A', shortcut: 'shift+a'}]},
    {commands: [{id: 'a', label: 'A', shortcut: 'ctrl+f13'}]},
    {commands: [{id: 'a', label: 'A', shortcut: 'ctrl+l'}, {id: 'b', label: 'B', shortcut: 'cmd+L'}]},
    {commands: [{id: 'a', label: ''}]},
    {commands: [{id: 'a', label: 'A', run: 'x'}]},
    {menus: [{id: 'a', label: 'A', menu: 'queue'}]},
    {page: {title: ''}},
    {page: {title: 'x'.repeat(31)}},
  ]) assert.ok(validate({...full, ...bad}).length, JSON.stringify(bad));
  const {main, permissions, ...noCode} = full;
  assert.ok(validate({...noCode, theme: {accent: '#ff8a3d'}}).some(e => e.includes('need code')));
  assert.ok(validate({id: 'dusk', name: 'Dusk', version: '1.0.0', kind: 'theme', theme: {accent: '#ff8a3d'}, page: {title: 'X'}}).length);
  assert.equal(parseShortcut('Shift+Ctrl+L'), 'ctrl+shift+l');
  assert.equal(parseShortcut('alt+f5'), 'alt+f5');
  assert.equal(parseShortcut('l'), null);
  assert.equal(checkCode(new TextEncoder().encode('glyph.on("track", () => {});'), 'main.js'), null);
  assert.ok(checkCode(new Uint8Array([0xff, 0xfe, 0]), 'main.js'));
  assert.ok(checkCode(new TextEncoder().encode('x'), 'code.wasm'));
});

test('schema 3: plugins, bundles, icons, spacing, a title bar page and the songs permission', () => {
  const plugin = {schema: 3, id: 'saved', name: 'Saved', version: '1.0.0', min_app: '0.16.0', kind: 'plugin', main: 'main.js',
    permissions: ['songs'], icon: 'icon.png', theme: {accent: '#ff8a3d'}, look: {spacing: 0.8, spacings: {rows: 0.6}}, page: {title: 'Saved', topbar: true, icon: 'radio'}};
  assert.deepEqual(validate(plugin), []);
  assert.ok(validate({...plugin, schema: 2}).some(e => e.includes('needs "schema": 3')));
  assert.ok(validate({...plugin, min_app: '0.15.4'}).length);
  assert.ok(validate({...plugin, look: {spacing: 3}}).length);
  assert.ok(validate({...plugin, look: {spacings: {moon: 1}}}).length);
  assert.ok(validate({...plugin, icon: 'icon.gif'}).length);
  assert.ok(validate({...plugin, page: {title: 'X', topbar: 'yes'}}).length);
  const bundle = {schema: 3, id: 'pack', name: 'Pack', version: '1.0.0', min_app: '0.16.0', kind: 'bundle', bundle: [{id: 'sakura'}, {id: 'glyph-rules', repo: 'glyphmusic/plugins'}]};
  assert.deepEqual(validate(bundle), []);
  assert.ok(validate({...bundle, bundle: []}).length);
  assert.ok(validate({...bundle, bundle: [{id: 'sakura'}, {id: 'sakura'}]}).length);
  assert.ok(validate({...bundle, main: 'main.js'}).length);
  assert.ok(validate({...plugin, bundle: [{id: 'sakura'}]}).length);
  assert.equal(checkPluginIcon('a.svg', new TextEncoder().encode('<svg></svg>')), null);
  assert.ok(checkPluginIcon('a.svg', new TextEncoder().encode('<svg><script>x</script></svg>')));
  assert.ok(checkPluginIcon('a.png', new Uint8Array(40)));
});

test('slots: own HTML in fixed places, and the downloads permission', async () => {
  const {checkSlotHtml, SLOT_PLACES, MAX_SLOTS} = await import('./manifest.mjs');
  const plugin = {schema: 3, id: 'saver', name: 'Saver', version: '1.0.0', min_app: '0.16.2', kind: 'plugin', main: 'main.js',
    permissions: ['playback', 'downloads'], slots: [{id: 'save', place: 'player', title: 'Save button'}, {id: 'tips', place: 'home.top'}]};
  assert.deepEqual(validate(plugin), []);
  assert.ok(PERMISSIONS.includes('downloads'));
  const slots = ['shell.top', 'shell.bottom', 'list', 'artist', 'queue'].map((place, i) => ({id: `p${i}`, place}));
  assert.deepEqual(validate({...plugin, min_app: '0.18.1', slots}), []);
  assert.ok(validate({...plugin, slots}).length);
  // Needs Glyph 0.16.2 and code; one slot per place and id; known places only.
  assert.ok(validate({...plugin, min_app: '0.16.0'}).some(e => e.includes('0.16.2')));
  assert.ok(validate({...plugin, main: undefined, permissions: []}).some(e => e.includes('need code')));
  for (const slots of [
    [{id: 'a', place: 'player'}, {id: 'b', place: 'player'}],
    [{id: 'a', place: 'player'}, {id: 'a', place: 'sidebar'}],
    [{id: 'Bad Id', place: 'player'}],
    [{id: 'a', place: 'moon'}],
    [{id: 'a', place: 'page'}],
    [{id: 'a', place: 'player', script: 'x.js'}],
    [{id: 'a', place: 'player', title: 'x'.repeat(41)}],
    SLOT_PLACES.slice(0, MAX_SLOTS + 1).map((p, i) => ({id: `s${i}`, place: p})),
    'player',
  ]) {
    assert.ok(validate({...plugin, page: undefined, slots}).length, JSON.stringify(slots).slice(0, 80));
  }
  assert.deepEqual(validate({...plugin, page: {title: 'Mine'}, slots: [{id: 'own', place: 'page'}]}), []);
  assert.ok(validate({id: 'dusk', name: 'Dusk', version: '1.0.0', kind: 'theme', theme: {accent: '#ff8a3d'}, slots: [{id: 'a', place: 'player'}]}).length);
  // What a slot may show: HTML and CSS, never anything that runs, loads or navigates.
  assert.equal(checkSlotHtml('<style>.b{color:var(--accent)}</style><button data-action="save">Save</button>'), null);
  for (const bad of ['<script>x</script>', '<IFRAME src=x>', '<meta http-equiv="refresh" content="0;url=https://x">', '<a href="javascript:x">x</a>',
    '<style>@import url(https://x/a.css)</style>', '<form action=https://x>', '<base href=https://x/>', 'a'.repeat(64 * 1024 + 1), 42]) {
    assert.ok(checkSlotHtml(bad), String(bad).slice(0, 40));
  }
});
