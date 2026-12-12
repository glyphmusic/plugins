# Glyph plugins

Plugins for [Glyph](https://github.com/glyphmusic/apps): colour themes, looks, extensions, plugins and bundles. A plugin (`"kind": "plugin"`, `"schema": 3`) holds a theme, a look and code in one manifest, can have its own `icon`, can mark songs in lists (permission `songs`), set spacing (`look.spacing`) and add a title bar button (`page.topbar`). A bundle (`"kind": "bundle"`) lists other plugins by id and installs them together. These need Glyph 0.16.0 (`"min_app": "0.16.0"`). Extensions can rename any text, hide settings, add their own settings page, sections on Glyph's pages and song menu entries, add commands (quick search and shortcuts), entries in the song, playlist, artist and album menus and their own page in the sidebar, and run code (a JavaScript file, or WebAssembly, in a sandbox) that controls playback, the library, search and settings and talks to the web, as far as its permissions allow. Glyph finds plugins under **Settings → Plugins**, and they are listed on [glyph.my/plugins](https://glyph.my/plugins).

**Full documentation: [docs.glyph.my/plugins](https://docs.glyph.my/plugins)**: [quickstart](https://docs.glyph.my/plugins/quickstart), [extensions](https://docs.glyph.my/plugins/extensions), [API reference](https://docs.glyph.my/plugins/api), [settings and menus](https://docs.glyph.my/plugins/settings-ui), [how plugins work](https://docs.glyph.my/plugins/how-it-works), [manifest reference](https://docs.glyph.my/plugins/manifest), [designing a theme](https://docs.glyph.my/plugins/themes), [looks](https://docs.glyph.my/plugins/looks), [testing](https://docs.glyph.my/plugins/testing), [publishing](https://docs.glyph.my/plugins/publishing), [troubleshooting](https://docs.glyph.my/plugins/troubleshooting).

Fastest start: **[use the plugin template](https://github.com/glyphmusic/plugin-template/generate)** for a theme, copy **[Rules](extensions/glyph-rules)** for a script (plain JavaScript, no build step), or **[the example extension](examples/now-playing)** for Rust.

Glyph looks for plugins in two places. It fetches both straight from GitHub on your device, without the Glyph server:

| Section in Glyph | Source | Can install |
|---|---|---|
| **Listed** | `index.json` in this repo. Each version is checked against the plugin rules (valid file, pinned version) before it is added. | everything |
| **Community** | every GitHub repo with the topic [`glyph-plugin`](https://github.com/topics/glyph-plugin). Nobody checks these. | plugins without code only (themes, looks, texts, hidden rows) |

The **web player** has plugins too, also straight from GitHub and kept in the browser. There, themes, looks (fonts, corners, spacing, icons, style sheet, layout), texts and hidden rows work; plugin code only runs in the app. A plugin that is only code shows "Only in the app" on the web.

Glyph caches the list for an hour. **Refresh** loads it again. Old versions of Glyph show plugins they don't understand as "Needs a newer Glyph".

> **Plugins are made by their authors, not by Glyph.** Glyph cannot say whether a plugin is good or bad, and people install plugins at their own risk. Being listed here only means the manifest follows the rules below; it is no review of quality or safety. Glyph shows this warning before the first install of each plugin. Plugins whose repo belongs to the `glyphmusic` organisation are Glyph's own: they show **By Glyph** and install without the warning (decided by the repo owner, never the `author` field).

## Make a theme

1. Create a GitHub repository and put a `glyph-plugin.json` at its root:

   ```json
   {
     "$schema": "https://raw.githubusercontent.com/glyphmusic/plugins/main/schema/glyph-plugin.schema.json",
     "schema": 1,
     "id": "midnight-coral",
     "name": "Midnight Coral",
     "version": "1.0.0",
     "author": "your-name",
     "description": "Coral accent on a deep blue glow.",
     "license": "MIT",
     "kind": "theme",
     "theme": {
       "accent": "#ff7a6b",
       "glow": ["#06103a", "#2a4fd6", "#ff9b8a"],
       "base": "#020308"
     }
   }
   ```

2. Add the topic `glyph-plugin` to the repository (the gear next to **About** on the repo page).

That's all. Your theme now appears under **Community** in Glyph and on [glyph.my/plugins](https://glyph.my/plugins).

To share it, link to `https://glyph.my/plugins/<id>`. That page shows your theme and has an **Install in Glyph** button, which opens `glyph://plugin/<id>` in the app.

### Fields

| Field | Required | Rules |
|---|---|---|
| `schema` | no | `1` for themes, `2` for extensions, `3` for plugins and bundles |
| `id` | yes | 2–40 characters: `a-z`, `0-9` and single dashes. It must be unique, so pick something specific. |
| `name` | yes | up to 40 characters |
| `version` | yes | semantic version (`1.0.0`). Raise it to ship an update. |
| `author`, `license` | no | up to 40 characters each |
| `description` | no | up to 200 characters |
| `min_app` | no | oldest Glyph version the plugin needs (`0.7.0`) |
| `max_app` | no | newest Glyph version the plugin works with: a version (`0.14.2`) or a whole minor line (`0.14` or `0.14.x`, any patch of it). See [Versions](#versions). |
| `changes` | no | what changed in this version, up to 300 characters. Glyph shows it with the update. |
| `kind` | yes | `"theme"` (or `"extension"`, `"plugin"` or `"bundle"`, see below) |
| `icon` | no | the plugin's own picture: path of a square `.png` (32 to 1024 pixels), `.webp` or `.svg` (no script), at most 256 KB. Needs `min_app` 0.16.0. |
| `bundle` | for bundles | 1 to 20 plugins, each `{ "id": "sakura" }` or `{ "id": "glyph-rules", "repo": "glyphmusic/plugins" }`. A bundle has nothing else (no code, theme, look, settings or permissions). Needs `"schema": 3`. |
| `theme.accent` | yes | `#rrggbb`: buttons, progress bars, highlights |
| `theme.glow` | no | three `#rrggbb` colours, dark to bright, used for the background glow while nothing plays. Without them each view uses its own colours. |
| `theme.base` | no | `#rrggbb` window background. It must stay near black (each channel at most `#24`), because text is drawn light on it. |

Glyph's built-in themes, as a starting point:

| Theme | accent | glow | base |
|---|---|---|---|
| Ember | `#ff8a3d` | `#3a1206` `#ff6516` `#ffc04a` | `#050302` |
| Ocean | `#4da3ff` | `#06124a` `#1d5cff` `#46dcff` | `#020308` |
| Forest | `#3ddc84` | `#04210f` `#1f9d55` `#9cf0b8` | `#020503` |

## Add a look

Try the examples in a build with shell support. [Grove](examples/grove)
uses a wide library and a shelf of liked songs. [Signal](examples/signal)
puts navigation on top and songs in a single column. Each folder contains a
manifest and a style sheet. Zip those two files together and install the zip
in Settings › Plugins, then select the theme in Appearance. Use the
[page and player selectors](https://docs.glyph.my/plugins/looks#styling-individual-pages)
to style individual views without requesting any permissions.

Plugins with code can also use `shell.top`, `shell.bottom`, `queue`, `list`
and `artist` as [slot locations](https://docs.glyph.my/plugins/slots).
These locations use the same sandbox and action bridge as other slots.

A theme changes colours. A **look** can change the whole interface: the font, how round corners are, Glyph's icons, the app icon, background pictures and a style sheet. Add a `look` object to a theme or an extension. It is pure data (no code), so it also installs from **Community**. Looks need Glyph 0.12.11 or newer, so set `"min_app": "0.12.11"`. The app icon, an own font file, `mono`, `home`, `sidebar`, `tabs`, `sidebar_position` and `splash` need Glyph 0.13.6, so set `"min_app": "0.13.6"` when you use one. `spacing` and `spacings` (space between and inside things, 0.5 tight to 2 airy; `spacings` sets single parts: `page`, `rows`, `grids`, `cards`, `sidebar`, `player`, `menus`, `dialogs`, `buttons`, `fields`, `settings`) need Glyph 0.16.0. The check refuses a lower `min_app`: an older Glyph would install the plugin without those parts.

```json
"look": {
  "font": "fonts/MyFont.woff2",
  "app_icon": "icon.png",
  "radius": 1.6,
  "backgrounds": ["backgrounds/night.webp"],
  "css": "look.css",
  "assets": ["textures/grain.png"],
  "icons": { "heart": "icons/heart.svg", "heart-fill": "icons/heart-fill.svg" }
}
```

Every field is optional, but a look needs at least one. File paths are relative to the manifest.

| Field | Rules |
|---|---|
| `font` | the font for all text: `inter` (Glyph's), `system`, `rounded`, `serif` or `mono` (from the system), or the path of your own font file (`.woff2`, `.woff`, `.ttf`, `.otf`, at most 2 MB). Own font files need Glyph 0.13.6 or newer. |
| `mono` | the monospaced font (numbers, ASCII art), like `font`. Needs Glyph 0.13.6 or newer. |
| `home`, `sidebar`, `tabs` | put parts in a new order or hide them: `{"order": ["mixes", "recent"], "hide": ["trending"]}`. Home page: `greeting`, `cards`, `recent`, `new_releases`, `mixes`, `recs`, `trending`. Sidebar: `home`, `search`, `library`, `now_playing`, `lists` (Settings always stays). Phone tabs: `home`, `search`, `library`. Needs Glyph 0.13.6 or newer. |
| `sidebar_position` | `"left"` (Glyph's) or `"right"`: where the sidebar sits on computers. The side panel (queue, lyrics) then opens on the other side. Needs Glyph 0.13.6 or newer. |
| `shell` | Arrange navigation, player placement, transport buttons, tools and the mobile dock. Add native music sections to Home. See [Looks](https://docs.glyph.my/plugins/looks#navigation-player-and-home-blocks). |
| `splash` | your own startup animation: `{"art": [rows of ASCII], "tint": [same rows, p = accent colour], "speed": 1}`, up to 40 rows of 60 characters. Shown from the next start. Needs Glyph 0.13.6 or newer. |
| `app_icon` | your own app icon: a square `.png`, 64 to 1024 pixels, at most 1 MB. Glyph shows it on the window, taskbar, tray and Dock (on Android in the app overview) while the look is in use. Needs Glyph 0.13.6 or newer. |
| `radius` | `0` to `2`: how round corners are. `0` square, `1` Glyph's (10 px), `2` very round. |
| `radii` | corners of single parts, `0` to `2` like `radius`: `{"covers": 0, "buttons": 2}`. Parts: `covers`, `buttons`, `fields`, `cards`, `menus`, `dialogs`, `player`. Parts not named follow `radius`. Needs Glyph 0.14.0 or newer. |
| `backgrounds` | up to 8 pictures (`.png`, `.jpg`, `.webp`, at most 8 MB each). People pick them in **Settings › Appearance › Background picture**; a look never switches the background by itself. |
| `css` | a `.css` file, at most 128 KB, added after Glyph's own styles for every window, menu and dialog. |
| `assets` | up to 40 files the style sheet may use with `url()`: fonts (`.woff2`, `.woff`, `.ttf`, `.otf`) and pictures (`.png`, `.jpg`, `.webp`, `.gif`, `.svg`), at most 2 MB each. |
| `icons` | Glyph icons to replace: icon name → `.svg` file (at most 32 KB). Names are the file names in [Glyph's icon folder](https://github.com/glyphmusic/apps/tree/main/assets/icons/ui) without `.svg`. Glyph draws the icon in the text colour, so only the shape counts. Toggles use `<name>-fill` when on (`heart-fill`), so replace both. |
| `icons_hover` | Optional hover-state `.svg` per icon name (same rules as `icons`): smoothly revealed when hovering the icon's button (e.g. a glowing star on a tree or an opening gift lid). |
| `icon_hover` | Hover animation per icon name: `none`, `hop`, `wiggle`, `grow`, `spin`, `turn`, `swing`, `sparkle` or `shake`. Overrides built-in sidebar hover animations (like the spinning `disc-3`) or disables them with `none`, and animates icons inside hovered buttons elsewhere. |

All files of one look together may have 32 MB.

A theme's look shows while that theme is picked. An extension's look shows while the extension is on. **Settings › Plugins** always looks like Glyph, so a look can always be turned off there (`Ctrl+Alt+P` opens it from anywhere).

### The style sheet

Glyph's class names can change in any version. Use these hooks instead, which stay: `:root` (set variables here), `[data-skin]` (the main window), `html[data-playing="true" | "false"]` (live playback state), `html[data-song-action="play" | "pause" | "next" | "prev" | "like" | "unlike" | "seek"]` (brief pulse on song actions) and `[data-part="…"]` with `titlebar`, `search-field`, `sidebar`, `page`, `side-panel`, `player-bar`, `settings`, `menu`, `dialog`, `toasts`, `tooltip`, `mini-player`, `tab-bar`, `mini-bar` or `now-playing`. Useful variables: `--font`, `--radius`, `--accent`, `--panel`, `--card`, `--border`, `--gap`. The full list is in [Looks](https://docs.glyph.my/plugins/looks).

```css
:root { --border: rgba(255, 183, 208, .22); }
[data-part="player-bar"] { border-radius: calc(var(--radius) * 2); }
```

A look never loads anything from the internet. Glyph refuses a style sheet that:

- uses `url()` for anything but a file in `assets` (no web addresses, no `data:`),
- uses `@import`, `@namespace`, `@charset`, `image-set(`, `image(`, `src(`, `element(`, `expression(`, `javascript:`, `-moz-binding` or `behavior:`,
- contains a backslash (`\`) or `<`,
- is not UTF-8, or has unbalanced `{ }`, an unclosed comment or an unclosed string.

Check your look with `node scripts/validate.mjs path/to/glyph-plugin.json`. It also checks that every file exists, has the right type and is not too big. [Sakura](themes/sakura) is an example theme with a look.

### Several plugins in one repo

Put each manifest in its own folder (`themes/coral/glyph-plugin.json`). Only a manifest at the repo root shows up under **Community**. Plugins in folders appear once they are in this index (`"path": "themes/coral"`).

## Get listed

Open a pull request that adds `plugins/<id>.json`:

```json
{
  "repo": "your-name/glyph-midnight-coral",
  "path": "",
  "rev": "0123456789abcdef0123456789abcdef01234567"
}
```

- `rev` is the full commit hash of the version to list. Glyph installs exactly that version.
- CI fetches the manifest at that commit and checks it (`node scripts/build-index.mjs --check`); for a look it also checks every file of the look; for extensions with code it also checks that `main` exists at that commit and is a WebAssembly module of at most 16 MiB. After the merge it rebuilds `index.json`.
- To ship an update, raise `version` in your repo and open a pull request that changes `rev`.

Installed plugins update automatically (unless the user turned that off) when a higher `version` from the same repository shows up. An update that asks for new permissions waits for the user to agree.

### Versions

The index remembers earlier versions: every `rev` this list pinned before (for plugins in this repo, every commit that changed the manifest). Up to 10 earlier versions are kept per plugin.

- **`min_app` and `max_app`** say which Glyph versions a version works with. A Glyph outside that range does not run the plugin. If it was installed already, it stays installed but **paused** (Settings › Plugins › Paused) until an update of Glyph or of the plugin fits.
- If the newest version does not fit someone's Glyph, Glyph offers the newest earlier version that does. So when you raise `min_app`, people on an older Glyph still get your last version for them.
- Each plugin's page in Glyph lists its versions. People can go back to an earlier one; Glyph then keeps it (**Keep this version**: no automatic updates) until they turn that off or pick the newest again.
- Write a short `changes` text for each version, so people see what is new before they update.

`max_app` and `changes` need Glyph 0.13.6 or newer; older versions ignore them.

## Make an extension

An extension is `"schema": 2, "kind": "extension"` plus any of:

| Field | What it does | Needs code |
|---|---|---|
| `strings` | texts by language: your own (`<id>.…`) and replacements for any of Glyph's. Each of your own keys needs an `en` text; a language without the key shows the English one | no |
| `hide` | Glyph settings rows to hide, by label key | no |
| `theme` | colours, as for a theme | no |
| `look` | font, corners, icons, background pictures and a style sheet ([see above](#add-a-look)) | no |
| `main` | your WebAssembly module (`wasm32-unknown-unknown`, no WASI) | – |
| `permissions` | `playback`, `library`, `search`, `settings`, `network`, `audio`, `lyrics_provider`, `songs` (read song details, mark songs in lists; Glyph 0.16.0), `downloads` (save songs and playlists for offline listening; Glyph 0.16.2) | yes |
| `network` | hosts the code may contact (`api.example.com`, `*.example.com`) | yes |
| `settings` | your own settings page and sections on Glyph's pages | yes |
| `menus` | entries in the song menu | yes |

### Plugins and bundles

`"schema": 3` and `"min_app": "0.16.0"` add two kinds:

- `"kind": "plugin"` does everything an extension does (colours, a look, code, settings, menus, commands, a page) in one manifest. Any kind can have an `icon` (a square `.png`, `.webp` or `.svg`, at most 256 KB). A page can add `"topbar": true` (a button in the title bar, with a status the code sets) and an `"icon"` name.
- `"kind": "bundle"` lists 1 to 20 other plugins (`"bundle": [{ "id": "sakura" }]`, each with an optional `repo`). It has nothing else. Glyph installs each listed plugin from the catalog with its own checks, and removing the bundle removes the plugins it installed.

Details: [manifest reference](https://docs.glyph.my/plugins/manifest).

### Slots: your own HTML in Glyph

With Glyph 0.16.2 (`"min_app": "0.16.2"`) a plugin with code can put its own HTML and CSS into fixed places: `home.top`, `home.bottom`, `sidebar`, `player`, `now_playing`, `search`, `library`, `page` and `settings`. Declare them in `slots` (`[{ "id": "save", "place": "player", "title": "Save for offline" }]`, one per place, up to 8), fill them with `glyph.slot(id, html)`, and answer presses with `glyph.onSlot(id, (e) => …)`: any element with `data-action="name"` sends a `slot` event with the action and the values of the slot's named fields.

Each slot is a locked box: a sandboxed frame with its own empty origin and a content policy that runs only Glyph's small bridge script and loads nothing from the network (pictures and fonts go in as `data:`). It can't see Glyph's page, the account or cookies, and links and forms don't work. Example: [`examples/save-button`](examples/save-button) puts a *Save offline* button in the player bar. Guide: [Slots](https://docs.glyph.my/plugins/slots).

Glyph 0.16.2 also adds app actions: `ui.search` with a `filter` (or `run: false` to only fill the field), `ui.navigate` (open Home, the library, a playlist, the queue, lyrics, …), `queue.play_next`, `player.radio` and, with the `downloads` permission, `library.download` (a song, several, a playlist, or the playing song). Account, keys and server calls stay closed to plugins.

Glyph runs the code in a sandbox (an interpreter with a time and memory budget). The code only reaches what its permissions allow, talks to Glyph in JSON, and can't touch your files. Users see every permission before they install, and again when an update asks for more.

Plugins with code install only from **Listed**: open a pull request here once your plugin works. See [the example extension](examples/now-playing) and the [API reference](https://docs.glyph.my/plugins/api).

## Tools for you and AI agents

Four scripts in `scripts/` (Node 22+, no dependencies) make a loop an AI agent can run on its own: search, edit, check, look, fix. The [plugin template](https://github.com/glyphmusic/plugin-template) has the full guide in its `AGENTS.md`.

Glyph itself answers the same over MCP, with no setup and nothing to install (Settings › Integrations › AI assistants): `plugin_api_search`, `check_own_plugin`, `install_own_plugin` and `screenshot`. That is the real app, so plugin code runs and the pictures are exactly what the user sees. The scripts below are for everything without the app: the browser demo, CI, or Glyph not running.

| Script | What it does |
|---|---|
| `node scripts/api.mjs <words>` | Searches everything a plugin can use or change: manifest fields, permissions, script functions and events, look parts (spacing, corners, layout), style sheet hooks and variables, icon names, Glyph's text keys (for `strings` and `hide`) and the docs. `--kind function`, `--kind text`, `--json`, `--kinds`. |
| `node scripts/validate.mjs` | Checks `glyph-plugin.json` and its files with Glyph's rules. |
| `node scripts/mcp.mjs` | The same three as an MCP server (stdio) for AI assistants: `search_plugin_api`, `validate_plugin`, `preview_plugin` (returns the screenshots as images). `--apps <clone of glyphmusic/apps>` starts the demo app when it is not running. |
| `node scripts/preview.mjs [folder]` | Screenshots of the plugin inside Glyph's demo app (home, a list, the player, its settings and its own page, computer and phone size) into `./preview/`. Needs Chrome, Edge or Chromium and the demo app running: `npm --prefix glyph-apps/glyph-ui run dev` (or `--app <url>`). The plugin's code does not run there. |

`api.mjs` reads `reference.json`. Rebuild it whenever the plugin API, the plugin docs or Glyph's texts change, from this repo with `glyph-apps` and `glyph-docs` next to it: `node scripts/build-reference.mjs`, then commit it.

## License

The tooling and the themes in this repository are MIT. Every plugin states its own license.

## Service setup and local extension APIs

Use secret text settings on the plugin's own page for user-supplied keys.
`required: true` keeps code stopped until setup is saved in secure storage.
Each field needs a `credential` declaration with an exact `host`, `path`,
`location` (`query` or `headers`) and `name`. The stored key is bound to those
values; another endpoint cannot reuse it. Keys have no defaults, never appear in `values.json` or plugin events, and
are not inherited from Glyph. `net.fetch` can inject a declared secret into
query parameters or headers through `credentials`.

See [the own-key Last.fm example](examples/glyph-lastfm-profile) and
[Services and keys](https://docs.glyph.my/plugins/services). Additional local
APIs supply lyrics (`lyrics.publish`), read the audio spectrum and set the
equalizer (`audio.*`), and edit the queue. A `progress` row displays live
values through `ui.update`. None grants raw server, account or admin access.

Run manifest security checks with `node --test scripts/manifest.test.mjs`.
