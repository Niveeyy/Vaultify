// Run with: node --test contrib/streamdeck/test/plugin.test.js

import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, stat, utimes, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const plugin = new URL("../io.github.niveeyy.vaultify.sdPlugin/", import.meta.url);
const { Unavailable, library, nowPlaying, send } = await import(new URL("bin/channel.js", plugin));
const { look } = await import(new URL("bin/pictures.js", plugin));
const { playVerb, uriFrom } = await import(new URL("bin/target.js", plugin));
const { wrap } = await import(new URL("bin/images.js", plugin));

/** A running Vaultify as Windows has it: a loopback port and a token. */
async function vaultify(t, answers, dir) {
  dir ??= await mkdtemp(join(tmpdir(), "vaultify-deck-"));
  const token = "ab".repeat(32);
  const asked = [];
  const server = createServer((socket) => {
    socket.on("error", () => {});
    socket.once("data", (data) => {
      const [given, line] = data.toString().split("\n");
      if (given !== token) return socket.end();
      asked.push(line);
      const reply = answers[line.slice("spotifast:".length)];
      socket.end(reply === undefined ? "spotifast!declined\n" : `spotifast:${reply}\n`);
    });
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  t.after(() => server.close());
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, "instance.key"), `${server.address().port}\n${token}\n`);
  return { dir, asked, server };
}

test("a verb reaches the running copy with its token", async (t) => {
  const { dir, asked } = await vaultify(t, { playpause: "ok" });
  assert.equal(await send("playpause", dir), "ok");
  assert.deepEqual(asked, ["spotifast:playpause"]);
});

test("a copy that was closed is passed over for one that runs", async (t) => {
  const { dir } = await vaultify(t, { mute: "ok" }, undefined);
  const closed = await vaultify(t, {}, join(dir, "scope-portable"));
  await new Promise((done) => closed.server.close(done));
  const later = new Date(Date.now() + 60_000);
  await utimes(join(closed.dir, "instance.key"), later, later);
  assert.equal(await send("mute", dir), "ok");
});

test("no running copy and a declined verb are told apart from an answer", async (t) => {
  await assert.rejects(send("mute", join(tmpdir(), "vaultify-deck-none")), Unavailable);
  const { dir } = await vaultify(t, {});
  await assert.rejects(send("mute", dir), Unavailable);
});

test("reads what is playing, from Vaultify 1.0.0 too", async (t) => {
  const old = "now playing\tGo\tThe Band\tFirst\t20000\t200000\t35\ton\ttrack\thttps://i.scdn.co/image/abc\tyes\tVaultify";
  const read = { playing: true, title: "Go", volume: 35, shuffle: true, repeat: "track", saved: true, artUrl: "https://i.scdn.co/image/abc" };
  const before = await vaultify(t, { nowplaying: old });
  assert.deepEqual(await nowPlaying(before.dir), { ...read, artFile: "" });
  const after = await vaultify(t, { nowplaying: `${old}\tC:\\art\\1.jpg` });
  assert.deepEqual(await nowPlaying(after.dir), { ...read, artFile: "C:\\art\\1.jpg" });
  const idle = await vaultify(t, { nowplaying: "now stopped" });
  assert.equal(await nowPlaying(idle.dir), null);
});

test("the library is empty when Vaultify does not know the request", async (t) => {
  const entries = [{ kind: "playlist", name: "Gym", uri: "spotify:playlist:a" }];
  const knows = await vaultify(t, { library: `library ${JSON.stringify(entries)}` });
  assert.deepEqual(await library(knows.dir), entries);
  const old = await vaultify(t, {});
  assert.deepEqual(await library(old.dir), []);
});

test("links in every shape become URIs, and names do not", () => {
  const uri = "spotify:playlist:37i9dQZF1DXcBWIGoYBM5M";
  assert.equal(uriFrom("https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M?si=x"), uri);
  assert.equal(uriFrom("https://open.spotify.com/intl-de/playlist/37i9dQZF1DXcBWIGoYBM5M"), uri);
  assert.equal(uriFrom(uri), uri);
  assert.equal(uriFrom("Daft Punk"), null);
  assert.equal(uriFrom("spotify:playlist:a b"), null);
});

test("a key plays its choice, then the listener's own name, then a search", async () => {
  const own = async () => [
    { kind: "artist", name: "Gym", uri: "spotify:artist:no" },
    { kind: "playlist", name: "Gym", uri: "spotify:playlist:mine" },
  ];
  assert.equal(await playVerb("playlist", { uri: "spotify:playlist:x", name: "X" }, own), "play-uri spotify:playlist:x");
  assert.equal(await playVerb("playlist", { text: " gym " }, own), "play-uri spotify:playlist:mine");
  assert.equal(await playVerb("artist", { text: "Soda\n Stereo" }, own), "play-search artist Soda Stereo");
  assert.equal(await playVerb("artist", {}, own), null);
});

test("a start key shows its own picture, or the one Spotify gives for a link", async (t) => {
  const file = new URL("imgs/plugin.png", plugin).pathname;
  const own = async () => [{ kind: "artist", name: "Me", uri: "spotifast-local-artist:00ff", image: file }];
  const mine = await look("artist", { text: "me" }, own);
  assert.equal(mine.name, "Me");
  assert.match(mine.image, /^data:image\/png;base64,/);

  const asked = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    asked.push(url);
    return url.includes("oembed")
      ? Response.json({ title: "Late night", thumbnail_url: "https://i.scdn.co/image/x" })
      : new Response(Uint8Array.of(0xff, 0xd8, 0xff));
  });
  const linked = await look("playlist", { text: "https://open.spotify.com/intl-de/playlist/abc?si=1" }, async () => []);
  assert.deepEqual(linked, { name: "Late night", image: "data:image/jpeg;base64,/9j/" });
  assert.deepEqual(asked, [
    "https://open.spotify.com/oembed?url=https%3A%2F%2Fopen.spotify.com%2Fplaylist%2Fabc",
    "https://i.scdn.co/image/x",
  ]);
  // A name nobody knows asks nobody.
  assert.deepEqual(await look("artist", { text: "Nobody" }, own), { name: "", image: "" });
  assert.equal(asked.length, 2);
});

test("names are broken into two short lines", () => {
  assert.equal(wrap("Gym"), "Gym");
  assert.equal(wrap("Night drive home alone"), "Night\ndrive home…");
  assert.equal(wrap("Donaudampfschifffahrt"), "Donaudamp…");
});

test("every picture and page the manifest names is there, and every action is in German", async () => {
  const manifest = JSON.parse(await readFile(new URL("manifest.json", plugin), "utf8"));
  const german = JSON.parse(await readFile(new URL("de.json", plugin), "utf8"));
  const exists = (path) => stat(new URL(path, plugin));
  await exists(manifest.CodePath);
  await exists(`${manifest.Icon}.png`);
  await exists(`${manifest.CategoryIcon}.svg`);
  for (const action of manifest.Actions) {
    await exists(`${action.Icon}.svg`);
    for (const state of action.States) await exists(`${state.Image}.svg`);
    if (action.PropertyInspectorPath) await exists(action.PropertyInspectorPath);
    assert.ok(german[action.UUID].Name, action.UUID);
  }
});
