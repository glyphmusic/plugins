// Save button: a slot in the player bar with one button. Pressing it saves
// the playing song for offline listening. Docs:
// https://docs.glyph.my/plugins/scripts (slots and app actions).
//
// The HTML runs in a locked box: no scripts of its own, nothing from the
// internet. A press on an element with data-action reaches this script as a
// "slot" event; the script answers by drawing the slot again.

const say = (key, vars = {}) =>
  glyph.text("save-button." + key).replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));

let song = null;
let saving = false;

function draw() {
  if (!song) return glyph.slot("save", null); // nothing plays: the slot stays empty
  const label = song.downloaded ? say("saved") : saving ? say("saving") : say("save");
  const ready = !song.downloaded && !saving;
  glyph.slot("save", `
    <style>
      .row { display: flex; align-items: center; height: 56px; }
      button { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
      button[disabled] { opacity: .6; cursor: default; }
      svg { width: 14px; height: 14px; }
    </style>
    <div class="row">
      <button ${ready ? 'class="accent" data-action="save"' : "disabled"}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 4v11m0 0 4.5-4.5M12 15l-4.5-4.5M5 20h14"/></svg>
        ${label}
      </button>
    </div>`);
}

function refresh() {
  song = glyph.player.state().song;
  saving = !!(song && song.downloading !== undefined && !song.downloaded);
  draw();
}

glyph.onSlot("save", (e) => {
  if (e.action !== "save" || !song) return;
  const { started } = glyph.library.download(); // no ref: the playing song
  if (started) glyph.toast(say("started", { title: song.title }));
  saving = true;
  draw();
});

glyph.on("track", refresh);
// Check again a little later, so the button turns into "Saved" once the song is there.
glyph.every(5000, () => { if (saving) refresh(); });
refresh();
