// The Stream Deck plugin: turns key presses and dial turns into Vaultify's
// control verbs, and shows what is playing on the keys. It uses Stream Deck's
// WebSocket protocol directly and needs nothing but the Node.js that Stream
// Deck brings.

import { readFile } from "node:fs/promises";
import { library, nowPlaying, send } from "./channel.js";
import { dataUri, key, wrap } from "./images.js";
import { playVerb } from "./target.js";

const ID = "io.github.niveeyy.vaultify.";
/** Percentage points for one press of a volume key and one notch of a dial. */
const KEY_STEP = 5;
const DIAL_STEP = 2;
/** How often the keys follow Vaultify, and how often it is looked for. */
const FOLLOW = 1000;
const LOOK = 3000;

const args = Object.fromEntries(
  process.argv.slice(2).flatMap((arg, i, all) => (arg.startsWith("-") ? [[arg.slice(1), all[i + 1]]] : [])),
);
const socket = new WebSocket(`ws://127.0.0.1:${args.port}`);
const tell = (event, context, payload) => socket.send(JSON.stringify({ event, context, payload }));

/** Keys and dials on screen: context -> { action, settings, drawn }. */
const shown = new Map();
/** What Vaultify last said: undefined while it is not running. */
let now;
let cover = { of: "", image: "" };

// ---- drawing ---------------------------------------------------------------

/** Sends a picture, title or dial text only when it changed. */
function show(context, event, payload) {
  const { drawn } = shown.get(context);
  const text = JSON.stringify(payload);
  if (drawn[event] === text) return;
  drawn[event] = text;
  tell(event, context, payload);
}

function draw(context) {
  const { action, settings } = shown.get(context);
  const image = (glyph, options) => show(context, "setImage", { image: dataUri(key(glyph, options)) });
  switch (action) {
    case "play-pause":
      image(now?.playing ? "pause" : "play", { cover: now ? cover.image : "", dim: !now });
      break;
    case "repeat":
      image("repeat", { dim: !now || now.repeat === "off", badge: now?.repeat === "track" ? "1" : "" });
      break;
    case "volume":
      show(context, "setFeedback", {
        title: now?.title || "Vaultify",
        value: now ? `${now.volume} %` : "–",
        indicator: now?.volume ?? 0,
      });
      break;
    case "artist":
    case "playlist":
      show(context, "setTitle", { title: wrap(settings.name ?? "") });
      break;
  }
}

/** The cover as a data URI: Vaultify's own file, or Spotify's address. */
async function loadCover({ artFile, artUrl }) {
  const of = artFile || artUrl;
  if (cover.of === of) return;
  let bytes;
  try {
    if (artFile) {
      bytes = await readFile(artFile);
    } else if (artUrl.startsWith("https://")) {
      const answer = await fetch(artUrl, { signal: AbortSignal.timeout(5000) });
      if (answer.ok) bytes = Buffer.from(await answer.arrayBuffer());
    }
  } catch {
    // The key goes without a cover until the next song.
  }
  const type = bytes?.[0] === 0x89 ? "image/png" : "image/jpeg";
  cover = { of, image: bytes ? `data:${type};base64,${bytes.toString("base64")}` : "" };
}

// ---- following Vaultify ----------------------------------------------------

let timer;
let following = false;

/** Reads what is playing, redraws, and comes back while anything shows it. */
async function follow() {
  clearTimeout(timer);
  if (following) return;
  following = true;
  let running = true;
  try {
    now = (await nowPlaying()) ?? undefined;
    if (now && [...shown.values()].some(({ action }) => action === "play-pause")) await loadCover(now);
  } catch {
    now = undefined;
    running = false;
  }
  following = false;
  for (const context of shown.keys()) draw(context);
  clearTimeout(timer);
  const live = [...shown.values()].some(({ action }) => ["play-pause", "repeat", "volume"].includes(action));
  if (live) timer = setTimeout(follow, running ? FOLLOW : LOOK);
}

/** Sends a verb for a key, which shows a warning when Vaultify is not there. */
async function run(context, verb) {
  try {
    if (!verb) throw new Error("the key is not set up");
    await send(verb);
    // Vaultify shows the result on its next frame.
    setTimeout(follow, 120);
  } catch (error) {
    tell("showAlert", context);
    socket.send(JSON.stringify({ event: "logMessage", payload: { message: `${verb}: ${error.message}` } }));
  }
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

// ---- events ----------------------------------------------------------------

function press(action, context, { settings, isInMultiAction }) {
  switch (action) {
    case "play-pause":
      return run(context, "playpause");
    case "repeat":
      return run(context, "repeat");
    case "mute":
      return run(context, "mute");
    case "volume-up":
    case "volume-down": {
      const by = action === "volume-up" ? KEY_STEP : -KEY_STEP;
      return isInMultiAction ? turn(context, by) : hold(context, by);
    }
    case "artist":
    case "playlist":
      return playVerb(action, settings, library).then((verb) => run(context, verb));
  }
}

/** Hands the settings page the listener's playlists or artists. */
async function offer(context, kind) {
  // The first answer may be from before Vaultify was asked, and the artists
  // take a moment to come from Spotify.
  for (const wait of [0, 400, 2500]) {
    await new Promise((done) => setTimeout(done, wait));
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
      shown.set(context, { action, settings: payload.settings ?? {}, drawn: {} });
      draw(context);
      follow();
      break;
    case "willDisappear":
      shown.delete(context);
      release(context);
      break;
    case "didReceiveSettings":
      if (shown.has(context)) {
        shown.get(context).settings = payload.settings;
        draw(context);
      }
      break;
    case "keyDown":
      press(action, context, payload);
      break;
    case "keyUp":
      release(context);
      break;
    case "dialRotate":
      turn(context, payload.ticks * DIAL_STEP);
      break;
    case "dialDown":
      run(context, "mute");
      break;
    case "touchTap":
      run(context, "playpause");
      break;
    case "sendToPlugin":
      if (payload.want === "library") offer(context, action);
      break;
    case "systemDidWakeUp":
      follow();
      break;
  }
});
