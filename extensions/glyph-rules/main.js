// Rules: a first-party Glyph plugin written as a script (no compiling).
// Sleep timer, quiet hours, a block list and skip rules. Docs:
// https://docs.glyph.my/plugins/scripts

const say = (key, vars = {}) =>
  glyph.text("glyph-rules." + key).replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));

// ---- block list and skip rules ----------------------------------------

let blocked = glyph.storage.get("blocked") ?? { artists: [], songs: [] };

function saveBlocked() {
  glyph.storage.set("blocked", blocked);
  applyRules();
  showPage();
}

/** Tells Glyph which songs to skip; Glyph skips them itself and shows a note. */
function applyRules() {
  const v = glyph.ui.values();
  const words = String(v.words ?? "").split(",").map((w) => w.trim()).filter(Boolean);
  glyph.player.skip({
    artists: blocked.artists,
    refs: blocked.songs.map((s) => s.ref),
    words,
    min_s: v.skip_short ? Number(v.min_s) : undefined,
    explicit: !!v.skip_explicit,
  });
  glyph.ui.update("blocked", { status: say("count", { a: blocked.artists.length, s: blocked.songs.length }) });
}

glyph.onMenu("block_song", (e) => {
  if (blocked.songs.some((s) => s.ref === e.song.ref)) return;
  blocked.songs.push({ ref: e.song.ref, title: e.song.title, artist: e.song.artist });
  saveBlocked();
  glyph.toast(say("blocked_song", { name: e.song.title }));
});

glyph.onMenu("block_artist", (e) => {
  if (!blocked.artists.includes(e.artist.name)) blocked.artists.push(e.artist.name);
  saveBlocked();
  glyph.toast(say("blocked_artist", { name: e.artist.name }));
});

// ---- playlist tools ---------------------------------------------------

glyph.onMenu("dedupe", (e) => {
  glyph.library.dedupe_playlist(e.playlist.id);
  glyph.toast(say("deduped", { name: e.playlist.name }));
});

glyph.onMenu("sort_artist", (e) => {
  glyph.library.sort_playlist(e.playlist.id, "artist");
  glyph.toast(say("sorted", { name: e.playlist.name }));
});

// ---- sleep timer ------------------------------------------------------

let sleep = null; // { timer, at } or { afterSong: true }

function stopSleep() {
  if (sleep?.timer) glyph.cancel(sleep.timer);
  sleep = null;
  showPage();
}

function sleepIn(minutes) {
  stopSleep();
  const at = Date.now() + minutes * 60_000;
  const timer = glyph.after(minutes * 60_000, () => {
    sleep = null;
    glyph.player.pause();
    glyph.toast(say("sleep_done"));
    showPage();
  });
  sleep = { timer, at };
  glyph.toast(say("sleep_set", { n: minutes }));
  showPage();
}

glyph.onCommand("sleep_15", () => sleepIn(15));
glyph.onCommand("sleep_30", () => sleepIn(30));
glyph.onCommand("sleep_60", () => sleepIn(60));
glyph.onCommand("sleep_song", () => {
  stopSleep();
  sleep = { afterSong: true };
  glyph.toast(say("sleep_song"));
  showPage();
});
glyph.onCommand("sleep_off", () => {
  stopSleep();
  glyph.toast(say("sleep_off"));
});

glyph.on("track_end", (e) => {
  if (sleep?.afterSong && e.reason === "finished") {
    sleep = null;
    glyph.player.pause();
    glyph.toast(say("sleep_done"));
    showPage();
  }
});

// ---- quiet hours ------------------------------------------------------

let loudVolume = null; // the volume before quiet hours turned it down

function inQuietHours(v) {
  const h = new Date().getHours(), from = Number(v.quiet_from), to = Number(v.quiet_to);
  return from <= to ? h >= from && h < to : h >= from || h < to;
}

function checkQuiet() {
  const v = glyph.ui.values();
  const quiet = v.quiet_on && inQuietHours(v);
  if (quiet && loudVolume === null) {
    const now = glyph.player.state().volume;
    if (now > v.quiet_volume) {
      loudVolume = now;
      glyph.player.volume(v.quiet_volume);
    }
  } else if (!quiet && loudVolume !== null) {
    glyph.player.volume(loudVolume);
    loudVolume = null;
  }
}

glyph.every(60_000, checkQuiet);

// ---- the Rules page ---------------------------------------------------

function showPage() {
  const rows = [];
  if (sleep) {
    const when = sleep.afterSong
      ? say("timer_song")
      : say("timer_at", { time: new Date(sleep.at).toTimeString().slice(0, 5) });
    rows.push({ id: "timer", title: say("timer"), subtitle: when, actions: [{ id: "off", label: say("cancel") }] });
  }
  // Row ids stay short (Glyph keeps 60 characters): the place in the list.
  blocked.artists.forEach((a, i) => {
    rows.push({ id: "a:" + i, title: a, value: say("artist"), actions: [{ id: "unblock", label: say("unblock") }] });
  });
  blocked.songs.forEach((s, i) => {
    rows.push({ id: "s:" + i, title: s.title, subtitle: s.artist, value: say("song"), actions: [{ id: "unblock", label: say("unblock") }] });
  });
  glyph.ui.page({ text: say("page_text"), empty: say("page_empty"), rows: rows.slice(0, 500) });
}

glyph.onPage((e) => {
  if (e.action === "open") return showPage();
  if (e.row === "timer") return stopSleep();
  if (e.action !== "unblock") return;
  const [kind, n] = e.row.split(":");
  if (kind === "a") blocked.artists.splice(Number(n), 1);
  if (kind === "s") blocked.songs.splice(Number(n), 1);
  saveBlocked();
});

// ---- start ------------------------------------------------------------

glyph.on("setting", () => {
  applyRules();
  checkQuiet();
});

applyRules();
checkQuiet();
showPage();
