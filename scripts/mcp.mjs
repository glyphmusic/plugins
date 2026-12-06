#!/usr/bin/env node
// MCP server for making Glyph plugins: lets an AI assistant search the plugin
// API, check a plugin and see screenshots of it inside Glyph, over MCP
// (stdio). It runs the scripts next to it (api.mjs, validate.mjs,
// preview.mjs, manifest.mjs), so keep them in the same folder.
//
// Tools:
//   search_plugin_api  { query, kind?, limit? }        fields, functions, events, parts, icons, text keys, docs
//   validate_plugin    { path? }                       Glyph's rules on glyph-plugin.json and its files
//   preview_plugin     { path?, page?, size?, lang? }  screenshots inside Glyph's demo app, as images
//
// Add it to an assistant, from the plugin's folder:
//   claude mcp add glyph-plugin -- node .glyph/mcp.mjs --apps .glyph/apps
//   or in .mcp.json: { "mcpServers": { "glyph-plugin": { "command": "node", "args": [".glyph/mcp.mjs", "--apps", ".glyph/apps"] } } }
//
// Options:
//   --app <url>    the demo app to take pictures in (default $GLYPH_APP or http://localhost:5173/)
//   --apps <dir>   a clone of glyphmusic/apps: when the demo app does not answer, the
//                  server starts it from there (npm run dev in glyph-ui; run `npm ci` there once)
//   --dir <dir>    the plugin folder (default: the folder the server starts in)
// No dependencies: Node 22+.

import {spawn, execFile, execFileSync} from 'node:child_process';
import {readFileSync, readdirSync, mkdtempSync, rmSync, existsSync, statSync} from 'node:fs';
import {join, resolve, dirname, extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {createServer} from 'node:net';

const here = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const flag = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
let appUrl = flag('app', process.env.GLYPH_APP || 'http://localhost:5173/');
const appsDir = flag('apps', process.env.GLYPH_APPS_DIR || '');
const pluginDir = resolve(flag('dir', process.cwd()));
const VERSION = '1.0.0';

// ---- running the scripts ---------------------------------------------------
function run(script, args, timeout = 240000) {
  return new Promise((ok) => {
    execFile(process.execPath, [join(here, script), ...args], {cwd: pluginDir, timeout, maxBuffer: 32 << 20, env: {...process.env, NO_COLOR: '1'}}, (err, stdout, stderr) => {
      ok({code: err ? (typeof err.code === 'number' ? err.code : 1) : 0, out: `${stdout}${stderr ? `\n${stderr}` : ''}`.trim()});
    });
  });
}
const folderOf = (p) => {
  const abs = resolve(pluginDir, p || '.');
  return existsSync(abs) && statSync(abs).isFile() ? dirname(abs) : abs;
};

// ---- the demo app (started from --apps when it is not up) --------------------
let appProc = null;
const answers = async (u) => { try { return (await fetch(u, {signal: AbortSignal.timeout(3000)})).ok; } catch { return false; } };
const freePort = () => new Promise((ok) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
async function ensureApp() {
  if (await answers(appUrl)) return null;
  if (!appsDir) return `The demo app at ${appUrl} does not answer. Start it (npm --prefix <glyph-apps>/glyph-ui run dev), or give this server --apps <clone of glyphmusic/apps>.`;
  const ui = join(resolve(appsDir), 'glyph-ui');
  if (!existsSync(join(ui, 'package.json'))) return `--apps ${appsDir} has no glyph-ui folder. Clone it: git clone --depth 1 https://github.com/glyphmusic/apps ${appsDir}`;
  if (!existsSync(join(ui, 'node_modules'))) return `Run once: npm --prefix ${join(appsDir, 'glyph-ui')} ci`;
  if (!appProc) {
    const port = await freePort();
    appUrl = `http://localhost:${port}/`;
    // One command string: Windows needs a shell for npm.
    appProc = spawn(`npm run dev -- --port ${port} --strictPort`, {cwd: ui, stdio: 'ignore', shell: true, detached: process.platform !== 'win32'});
    appProc.on('exit', () => { appProc = null; });
  }
  for (let i = 0; i < 90; i++) {
    if (await answers(appUrl)) return null;
    await new Promise((r) => setTimeout(r, 1000));
  }
  return `The demo app in ${appsDir} did not start within 90 seconds.`;
}
// The whole tree (shell, npm, vite), so no dev server stays behind.
const stopApp = () => {
  if (!appProc?.pid) return;
  try {
    if (process.platform === 'win32') execFileSync('taskkill', ['/pid', String(appProc.pid), '/T', '/F'], {stdio: 'ignore'});
    else process.kill(-appProc.pid);
  } catch { try { appProc.kill(); } catch { /* gone */ } }
};
process.on('exit', stopApp);
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(0));

// ---- tools ---------------------------------------------------------------
const TOOLS = [
  {
    name: 'search_plugin_api',
    description: 'Search everything a Glyph plugin can use or change: manifest fields, permissions, script functions (glyph.*) and events, look parts (spacing, corners, home, sidebar, tabs), style sheet hooks and variables, icon names for look.icons, Glyph\'s text keys for strings and hide, and the plugin docs. Search before you guess a name.',
    inputSchema: {type: 'object', properties: {
      query: {type: 'string', description: 'Words to look for, like "spacing", "toast", "liked songs".'},
      kind: {type: 'string', description: 'Only this kind (or the start of it): function, event, field, permission, script, part, css, icon, text, doc, settings page, row type, menu.'},
      limit: {type: 'integer', description: 'Most results (default 25).'},
    }, required: ['query']},
  },
  {
    name: 'validate_plugin',
    description: 'Check glyph-plugin.json and the files it names (code, look files, icons) with the rules Glyph uses. Fix every problem it names before you preview or publish.',
    inputSchema: {type: 'object', properties: {path: {type: 'string', description: 'The plugin folder or its glyph-plugin.json (default: the plugin folder).'}}},
  },
  {
    name: 'preview_plugin',
    description: 'Screenshots of the plugin inside Glyph (its demo app): home, a list, the player, the plugin\'s detail page, its own settings page and its own page, at computer and phone size. Look at them to check colours, contrast, spacing, icons and texts, then fix and preview again. The plugin\'s code does not run there: settings show defaults and its own page stays empty.',
    inputSchema: {type: 'object', properties: {
      path: {type: 'string', description: 'The plugin folder (default: the plugin folder).'},
      page: {type: 'string', description: 'Only one screen: home, list, player, settings, plugin-settings, page or settings/<glyph page>.'},
      size: {type: 'string', description: 'desktop (1440x900), phone (390x844) or WxH; default both.'},
      lang: {type: 'string', description: 'The app language (default en).'},
    }},
  },
];

async function callTool(name, a = {}) {
  if (name === 'search_plugin_api') {
    const args = [String(a.query ?? ''), '--limit', String(a.limit ?? 25)];
    if (a.kind) args.push('--kind', String(a.kind));
    const r = await run('api.mjs', args, 60000);
    return {content: [{type: 'text', text: r.out || 'nothing found'}], isError: r.code !== 0 && !r.out.startsWith('nothing found')};
  }
  if (name === 'validate_plugin') {
    const dir = folderOf(a.path);
    const r = await run('validate.mjs', [join(dir, 'glyph-plugin.json')], 60000);
    return {content: [{type: 'text', text: r.out}], isError: r.code !== 0};
  }
  if (name === 'preview_plugin') {
    const why = await ensureApp();
    if (why) return {content: [{type: 'text', text: why}], isError: true};
    const out = mkdtempSync(join(tmpdir(), 'glyph-mcp-preview-'));
    try {
      const args = [folderOf(a.path), '--app', appUrl, '--out', out, '--format', 'jpeg'];
      for (const k of ['page', 'size', 'lang']) if (a[k]) args.push(`--${k}`, String(a[k]));
      const r = await run('preview.mjs', args);
      const files = readdirSync(out).filter((f) => extname(f) === '.jpg').sort();
      const content = [{type: 'text', text: `${files.length} screenshot(s): ${files.map((f) => f.slice(0, -4)).join(', ')}${r.out.includes('problems:') ? `\n${r.out.slice(r.out.indexOf('problems:'))}` : ''}${r.code ? `\n${r.out}` : ''}`}];
      for (const f of files) {
        content.push({type: 'text', text: f.slice(0, -4)});
        content.push({type: 'image', data: readFileSync(join(out, f)).toString('base64'), mimeType: 'image/jpeg'});
      }
      return {content, isError: r.code !== 0 && !files.length};
    } finally {
      rmSync(out, {recursive: true, force: true});
    }
  }
  return {content: [{type: 'text', text: `unknown tool ${name}`}], isError: true};
}

// ---- MCP over stdio (JSON-RPC, one message per line) -----------------------
const send = (m) => process.stdout.write(`${JSON.stringify({jsonrpc: '2.0', ...m})}\n`);
async function handle(msg) {
  const {id, method, params} = msg;
  if (id === undefined) return; // notifications
  try {
    if (method === 'initialize') {
      return send({id, result: {
        protocolVersion: params?.protocolVersion ?? '2025-06-18',
        capabilities: {tools: {}},
        serverInfo: {name: 'glyph-plugin', version: VERSION},
        instructions: 'Tools for making a Glyph plugin. Loop: search_plugin_api before you use a name, edit the files, validate_plugin, preview_plugin and look at the pictures, fix, repeat.',
      }});
    }
    if (method === 'ping') return send({id, result: {}});
    if (method === 'tools/list') return send({id, result: {tools: TOOLS}});
    if (method === 'tools/call') return send({id, result: await callTool(params?.name, params?.arguments)});
    send({id, error: {code: -32601, message: `unknown method ${method}`}});
  } catch (e) {
    send({id, error: {code: -32603, message: e.message}});
  }
}
let buf = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (d) => {
  buf += d;
  let i;
  while ((i = buf.indexOf('\n')) >= 0) {
    const line = buf.slice(0, i).trim();
    buf = buf.slice(i + 1);
    if (!line) continue;
    let msg;
    try { msg = JSON.parse(line); } catch { send({id: null, error: {code: -32700, message: 'parse error'}}); continue; }
    void handle(msg);
  }
});
process.stdin.on('end', () => process.exit(0));
