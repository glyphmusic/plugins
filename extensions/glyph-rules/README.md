# Rules

A Glyph plugin made by the Glyph team, written as a plain script (`main.js`, no build step). It shows what a script can do in about 200 lines:

- **Sleep timer**: commands in the quick search (Ctrl+K): 15 minutes, 30 minutes (also Ctrl+Alt+S), 1 hour, after this song, off.
- **Quiet hours**: turns the volume down between two hours and back up after.
- **Block list**: "Block this artist" in the artist menu and "Never play this song" in the song menu. Glyph then skips them by itself (`player.skip`).
- **Skip rules**: skip short songs, explicit songs and titles with words like "live" or "remix".
- **Playlist tools**: "Remove duplicates" and "Sort by artist" in the playlist menu.
- **Own page**: "Rules" in the sidebar lists what is blocked and the sleep timer, with buttons to undo.

Needs Glyph 0.15.4. Permissions: `playback`, `library`.

To make your own: copy this folder, change `id` and `name` in `glyph-plugin.json`, and edit `main.js`. See [scripts](https://docs.glyph.my/plugins/scripts).
