// Talks to the running Vaultify over the private channel its own `spotifast`
// command uses (src/single_instance.rs): one connection per request, one line
// each way. On Windows it is a loopback port that wants the token Vaultify
// writes to the user's profile; on macOS and Linux a socket only the user can
// open.

import { readFile, readdir, stat } from "node:fs/promises";
import { connect } from "node:net";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

const PREFIX = "spotifast:";
const REPLY_TIME = 3000;

/** Vaultify is not running, or declined the request. */
export class Unavailable extends Error {}

function instanceDir() {
  if (process.platform === "win32") {
    const local = process.env.LOCALAPPDATA ?? join(homedir(), "AppData", "Local");
    return join(local, "paolino", "spotifast", "data", "instance");
  }
  if (process.platform === "darwin") return join(tmpdir(), "spotifast");
  return join(process.env.XDG_RUNTIME_DIR ?? tmpdir(), "spotifast");
}

/**
 * Every copy that may be running, the one started last first: the installed
 * copy, and portable ones, which keep a folder of their own beside it.
 */
async function slots(dir) {
  const names = await readdir(dir).catch(() => []);
  const paths = [dir, ...names.filter((name) => name.startsWith("scope-")).map((name) => join(dir, name))];
  const files = paths.flatMap((path) => [join(path, "instance.key"), join(path, "instance.sock")]);
  const found = await Promise.all(
    files.map(async (path) => {
      const info = await stat(path).catch(() => null);
      return info && { path, started: info.mtimeMs };
    }),
  );
  return found.filter(Boolean).sort((a, b) => b.started - a.started);
}

async function address(path) {
  if (path.endsWith(".sock")) return { options: { path }, token: "" };
  const [port, token] = (await readFile(path, "utf8")).split("\n");
  return { options: { host: "127.0.0.1", port: Number(port) }, token: `${token}\n` };
}

function exchange({ options, token }, verb) {
  return new Promise((resolve, reject) => {
    const socket = connect(options);
    const chunks = [];
    socket.setTimeout(REPLY_TIME, () => socket.destroy(new Error("no answer")));
    socket.on("connect", () => socket.write(`${token}${PREFIX}${verb}\n`));
    socket.on("data", (chunk) => chunks.push(chunk));
    socket.on("error", reject);
    socket.on("close", () => {
      const line = Buffer.concat(chunks).toString("utf8").split("\n")[0];
      if (line.startsWith(PREFIX)) resolve(line.slice(PREFIX.length));
      else reject(new Error("declined"));
    });
  });
}

/** Sends one verb to the running copy and returns its reply. */
export async function send(verb, dir = instanceDir()) {
  for (const slot of await slots(dir)) {
    try {
      return await exchange(await address(slot.path), verb);
    } catch {
      // A copy that was closed leaves its file behind: try the next.
    }
  }
  throw new Unavailable("Vaultify is not running, or did not take it");
}

/** What is playing, or null when nothing is. */
export async function nowPlaying(dir) {
  const reply = await send("nowplaying", dir);
  const fields = reply.slice("now ".length).split("\t");
  if (fields.length < 9) return null;
  return {
    playing: fields[0] === "playing",
    title: fields[1],
    shuffle: fields[7] === "on",
    volume: Number(fields[6]),
    repeat: fields[8],
    artUrl: fields[9] ?? "",
    saved: fields[10] === "yes",
    artFile: fields[12] ?? "",
  };
}

/**
 * The listener's playlists and artists, as `{ kind, name, uri, image }`, the
 * image a file or an address. Vaultify 1.0.0 does not know the request and
 * gives none.
 */
export async function library(dir) {
  try {
    const read = async () => JSON.parse((await send("library", dir)).slice("library ".length));
    const entries = await read();
    if (entries.length) return entries;
    // The first request makes Vaultify write the list.
    await new Promise((done) => setTimeout(done, 300));
    return await read();
  } catch {
    return [];
  }
}
