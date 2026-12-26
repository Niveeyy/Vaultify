// Pictures as data URIs, the only form Stream Deck takes on a drawn key:
// covers, and the pictures of the artists and playlists on the start keys.

import { readFile } from "node:fs/promises";
import { names, uriFrom } from "./target.js";

const TYPES = [
  ["image/png", [0x89, 0x50]],
  ["image/jpeg", [0xff, 0xd8]],
  ["image/webp", [0x52, 0x49]],
];

const get = (url) => fetch(url, { signal: AbortSignal.timeout(5000) });

/** Reads a picture from a file or an https address; "" when it can't. */
export async function load(source) {
  try {
    let bytes;
    if (source.startsWith("https://")) {
      const answer = await get(source);
      if (!answer.ok) return "";
      bytes = Buffer.from(await answer.arrayBuffer());
    } else {
      bytes = await readFile(source);
    }
    const type = TYPES.find(([, magic]) => magic.every((byte, i) => bytes[i] === byte));
    return type ? `data:${type[0]};base64,${bytes.toString("base64")}` : "";
  } catch {
    return "";
  }
}

/**
 * The name and picture of what a start key plays: from the listener's
 * library, or for a link from Spotify's public preview of it, which needs no
 * sign-in. Empty when neither knows it.
 */
export async function look(kind, settings, library) {
  const own = (await library()).find((entry) => names(entry, kind, settings));
  if (own?.image) return { name: own.name, image: await load(own.image) };
  const [, type, id] = /^spotify:(playlist|artist|album|track):(\w+)$/.exec(
    own?.uri ?? settings.uri ?? uriFrom((settings.text ?? "").trim()) ?? "",
  ) ?? [];
  if (id) {
    try {
      const page = encodeURIComponent(`https://open.spotify.com/${type}/${id}`);
      const answer = await get(`https://open.spotify.com/oembed?url=${page}`);
      const { title = "", thumbnail_url: thumbnail = "" } = await answer.json();
      return { name: title, image: thumbnail.startsWith("https://") ? await load(thumbnail) : "" };
    } catch {
      // Offline, or not public.
    }
  }
  return { name: own?.name ?? "", image: "" };
}
