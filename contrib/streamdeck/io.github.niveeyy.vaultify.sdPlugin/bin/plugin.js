// The Stream Deck plugin: turns key presses and dial turns into Vaultify's
// control verbs, and shows what is playing on the keys. It uses Stream Deck's
// WebSocket protocol directly and needs nothing but the Node.js that Stream
// Deck brings.

import { library, nowPlaying, send } from "./channel.js";
import { coverKey, dataUri, glyph, key, pictureKey, wrap } from "./images.js";
import { load, look } from "./pictures.js";
import { playVerb } from "./target.js";

const ID = "io.github.niveeyy.vaultify.";
/** Defaults for the settings, the same as in ui/settings.js. */
const KEY_STEP = 5;
const DIAL_STEP = 2;
const SLEEP_MINUTES = 30;
/** How often the keys follow Vaultify, and how often it is looked for. */
const FOLLOW = 1000;
const LOOK = 3000;
/** The time for a second and third tap on the play key. */
const TAP = 350;

const args = Object.fromEntries(
  process.argv.slice(2).flatMap((arg, i, all) => (arg.startsWith("-") ? [[arg.slice(1), all[i + 1]]] : [])),
);
const socket = new WebSocket(`ws://127.0.0.1:${args.port}`);
const tell = (event, context, payload) => socket.send(JSON.stringify({ event, context, payload }));
const pause = (ms) => new Promise((done) => setTimeout(done, ms));

/** Keys and dials on screen: context -> { action, settings, drawn, found }. */
const shown = new Map();
/** What Vaultify last said: undefined while it is not running. */
let now;
let cover = { of: "", image: "" };
/** The sleep timer: when it ends and what ends it. */
let sleep;

// ---- drawing ---------------------------------------------------------------

/** Sends a picture, title or dial text only when it changed. */
function show(context, event, payload) {
  const { drawn } = shown.get(context);
  const text = JSON.stringify(payload);
  if (drawn[event] === text) return;
  drawn[event] = text;
  tell(event, context, payload);
}

const stepOf = ({ step }, normal) => Number(step) || normal;

function draw(context) {
  const { action, settings, found } = shown.get(context);
  const image = (svg) => show(context, "setImage", { image: dataUri(svg) });
  const dim = !now;
  switch (action) {
    case "play-pause":
      if (now && cover.image) image(coverKey(cover.image, now.playing));
      else image(key(now?.playing ? "pause" : "play", { dim, lit: now?.playing }));
      break;
    case "volume-up":
      image(key(action, { label: `+${stepOf(settings, KEY_STEP)}` }));
      break;
    case "volume-down":
      image(key(action, { label: `−${stepOf(settings, KEY_STEP)}` }));
      break;
    case "mute":
      image(key("mute", { lit: now?.volume === 0 }));
      break;
    case "shuffle":
      image(key("shuffle", { dim, lit: now?.shuffle }));
      break;
    case "repeat":
      image(key(now?.repeat === "track" ? "repeat-one" : "repeat", { dim, lit: now && now.repeat !== "off" }));
      break;
    case "like":
      image(key(now?.saved ? "liked" : "like", { dim, lit: now?.saved }));
      break;
    case "sleep": {
      const left = sleep && Math.max(1, Math.ceil((sleep.ends - Date.now()) / 60_000));
      image(key("sleep", { lit: Boolean(sleep), label: `${left ?? stepOf(settings, SLEEP_MINUTES)} min` }));
      break;
    }
    case "volume":
      show(context, "setFeedback", {
        title: now?.title || "Vaultify",
        value: now ? `${now.volume} %` : "–",
        indicator: now?.volume ?? 0,
        icon: (now && cover.image) || dataUri(glyph("volume-up", 48)),
      });
      break;
    case "artist":
    case "playlist":
      image(found?.image ? pictureKey(found.image) : key(action));
      show(context, "setTitle", { title: wrap(settings.name || found?.name || "") });
      break;
  }
}

const drawAll = () => [...shown.keys()].forEach(draw);

/** Finds the picture for a start key, asking again while Vaultify loads. */
async function find(context) {
  const key = shown.get(context);
  const { settings } = key;
  for (const wait of [0, 3000, 10_000]) {
    await pause(wait);
    // Gone, or set to something else, which looks for itself.
    if (shown.get(context) !== key || key.settings !== settings) return;
    const found = await look(key.action, settings, library);
    if (shown.get(context) !== key || key.settings !== settings) return;
    key.found = found;
    draw(context);
    if (found.image) return;
  }
}

/** Takes new settings for a key and redraws it. */
function set(context, settings) {
  const key = shown.get(context);
  key.settings = settings;
  key.found = undefined;
  draw(context);
  if (["artist", "playlist"].includes(key.action) && (settings.uri || settings.text)) find(context);
}

// ---- following Vaultify ----------------------------------------------------

let timer;
let following = false;
let running = false;

/** Reads what is playing, redraws, and comes back while any key shows. */
async function follow() {
  clearTimeout(timer);
  if (following) return;
  following = true;
  const before = running;
  try {
    now = (await nowPlaying()) ?? undefined;
    running = true;
    const of = now && (now.artFile || now.artUrl);
    if (of && of !== cover.of && [...shown.values()].some(({ action }) => ["play-pause", "volume"].includes(action))) {
      cover = { of, image: await load(of) };
    }
  } catch {
    now = undefined;
    running = false;
  }
  following = false;
  drawAll();
  // Vaultify has just started: it may know pictures nobody else does.
  if (running && !before) {
    for (const [context, { action, settings, found }] of shown) {
      if (["artist", "playlist"].includes(action) && !found?.image) set(context, settings);
    }
  }
  clearTimeout(timer);
  if (shown.size) timer = setTimeout(follow, running ? FOLLOW : LOOK);
}

/** Verbs go out one after the other, in the order of the presses. */
let line = Promise.resolve();

function run(context, verb) {
  line = line.then(async () => {
    try {
      if (!verb) throw new Error("the key is not set up");
      await send(verb);
      // Vaultify shows the result on its next frame.
      setTimeout(follow, 120);
    } catch (error) {
      warn(context, verb, error);
    }
  });
  return line;
}

function warn(context, verb, error) {
  tell("showAlert", context);
  socket.send(JSON.stringify({ event: "logMessage", payload: { message: `${verb}: ${error.message}` } }));
}

// ---- play key --------------------------------------------------------------

/** Taps not yet settled: context -> { count, timer }. */
const taps = new Map();

/**
 * One tap plays or pauses at once, so the key never waits. A second tap takes
 * that back and goes to the next song; a third starts the song over, or goes
 * to the one before when it has only just begun, as Previous does.
 */
function tap(context) {
  const count = (taps.get(context)?.count ?? 0) + 1;
  clearTimeout(taps.get(context)?.timer);
  if (count === 1) run(context, "playpause");
  if (count === 2) run(context, "play");
  const settle = () => {
    taps.delete(context);
    if (count > 1) run(context, count === 2 ? "next" : "previous");
  };
  taps.set(context, { count, timer: setTimeout(settle, TAP) });
}

// ---- volume ----------------------------------------------------------------

let owed = 0;
let turning = false;

/** Adds up quick turns, so a fast spin is a few requests and not dozens. */
async function turn(context, by) {
  owed += by;
  if (turning) return;
  turning = true;
  while (owed) {
    const step = Math.max(-100, Math.min(100, owed));
    owed -= step;
    await run(context, `volume-by ${step}`);
  }
  turning = false;
}

let skipped = 0;

/** One song for a turn, however many notches it had. */
function skip(context, ticks) {
  if (Date.now() - skipped < 400) return;
  skipped = Date.now();
  run(context, ticks > 0 ? "next" : "previous");
}

/** Held volume keys: context -> timer. */
const held = new Map();

function hold(context, by) {
  release(context);
  turn(context, by);
  const again = () => {
    turn(context, by);
    held.set(context, setTimeout(again, 150));
  };
  held.set(context, setTimeout(again, 450));
}

function release(context) {
  clearTimeout(held.get(context));
  held.delete(context);
}

// ---- start keys and sleep timer ----------------------------------------------

/** Plays what the key is set to, shuffled or in order if the key says so. */
async function start(context, action, settings) {
  const verb = await playVerb(action, settings, library);
  const mode = { on: "shuffled", off: "in-order" }[settings.shuffle];
  if (!verb || !mode) return run(context, verb);
  if (verb.startsWith("play-uri")) {
    try {
      await send(`${verb} ${mode}`);
      setTimeout(follow, 120);
      return;
    } catch {
      // Vaultify 1.0.0 has no such verb, and a search never does.
    }
  }
  const before = now?.title;
  await run(context, verb);
  // Shuffle belongs to what is playing, so the new songs have to be there.
  for (let wait = 0; wait < 10 && now?.title === before; wait++) await pause(400);
  run(context, `shuffle-set ${settings.shuffle}`);
}

/** Starts the sleep timer, or stops the one running. */
function doze(context, settings) {
  if (sleep) {
    clearTimeout(sleep.timer);
    sleep = undefined;
  } else {
    const time = stepOf(settings, SLEEP_MINUTES) * 60_000;
    const end = () => {
      sleep = undefined;
      run(context, "pause");
    };
    sleep = { ends: Date.now() + time, timer: setTimeout(end, time) };
  }
  drawAll();
}

// ---- events ----------------------------------------------------------------

const VERBS = { next: "next", previous: "previous", repeat: "repeat", mute: "mute", shuffle: "shuffle", like: "save-toggle" };

function press(action, context, { settings, isInMultiAction }) {
  if (VERBS[action]) return run(context, VERBS[action]);
  switch (action) {
    case "play-pause":
      return isInMultiAction ? run(context, "playpause") : tap(context);
    case "volume-up":
    case "volume-down": {
      const by = stepOf(settings, KEY_STEP) * (action === "volume-up" ? 1 : -1);
      return isInMultiAction ? turn(context, by) : hold(context, by);
    }
    case "artist":
    case "playlist":
      return start(context, action, settings);
    case "sleep":
      return doze(context, settings);
  }
}

/** Hands the settings page the listener's playlists or artists. */
async function offer(context, kind) {
  // The artists take a moment to come from Spotify.
  for (const wait of [0, 2500]) {
    await pause(wait);
    const entries = (await library()).filter((entry) => entry.kind === kind);
    if (entries.length) tell("sendToPropertyInspector", context, { entries });
  }
}

socket.addEventListener("open", () => {
  socket.send(JSON.stringify({ event: args.registerEvent, uuid: args.pluginUUID }));
});
// Stream Deck has closed, or restarts the plugin.
socket.addEventListener("close", () => process.exit(0));
socket.addEventListener("message", ({ data }) => {
  const { event, action: uuid = "", context, payload = {} } = JSON.parse(data);
  const action = uuid.slice(ID.length);
  switch (event) {
    case "willAppear":
      shown.set(context, { action, drawn: {} });
      set(context, payload.settings ?? {});
      follow();
      break;
    case "willDisappear":
      shown.delete(context);
      release(context);
      break;
    case "didReceiveSettings":
      if (shown.has(context)) set(context, payload.settings);
      break;
    case "keyDown":
      press(action, context, payload);
      break;
    case "keyUp":
      release(context);
      break;
    case "dialRotate":
      if (payload.settings?.turn === "skip") skip(context, payload.ticks);
      else turn(context, payload.ticks * stepOf(payload.settings ?? {}, DIAL_STEP));
      break;
    case "dialDown":
      tap(context);
      break;
    case "touchTap":
      run(context, "mute");
      break;
    case "sendToPlugin":
      if (payload.want === "library") offer(context, action);
      break;
    case "systemDidWakeUp":
      follow();
      break;
  }
});
