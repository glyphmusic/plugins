# Save button

A small example of a **slot**: the plugin puts its own button into the
player bar. Pressing it saves the playing song for offline listening.

- `glyph-plugin.json` declares the slot (`"place": "player"`) and asks for
  `playback` (to see the playing song) and `downloads` (to save it).
- `main.js` draws the button with `glyph.slot("save", html)` and listens for
  presses with `glyph.onSlot("save", ...)`. The button has
  `data-action="save"`, so a press sends the plugin a `slot` event.
- `glyph.library.download()` without a song saves the playing one.

The HTML shows in a locked box: it can't run its own scripts, load anything
from the internet or see the rest of Glyph. See
[the slots guide](https://docs.glyph.my/plugins/slots).

Try it: copy this folder into Glyph's plugins folder (**Settings › Plugins ›
Plugins folder › Open folder**) and press **Reload**. It shows up as *local*.
