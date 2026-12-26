// What a "start artist" or "start playlist" key plays: a Spotify link, one of
// the listener's own playlists or artists, or a name to search for.

const LINK = /^https?:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(playlist|artist|album|track)\/([A-Za-z0-9]+)/;
const URI = /^spotify(?::[A-Za-z0-9._%+-]+)+$|^spotifast-local-artist:[A-Za-z0-9]+$/;

/** The URI a link or URI names, or null for anything else. */
export function uriFrom(text) {
  const link = LINK.exec(text);
  if (link) return `spotify:${link[1]}:${link[2]}`;
  return URI.test(text) ? text : null;
}

/** Whether `entry` is what a key is set to. */
export function names(entry, kind, settings) {
  const text = (settings.text ?? "").trim();
  const uri = settings.uri || uriFrom(text);
  return uri ? entry.uri === uri : Boolean(text) && entry.kind === kind && same(entry.name, text);
}

const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * The verb that plays what the key is set to, or null when it is not set.
 * A typed name means the listener's own playlist or artist of that name
 * before anything Spotify's search would find.
 */
export async function playVerb(kind, settings, library) {
  if (settings.uri) return `play-uri ${settings.uri}`;
  const text = (settings.text ?? "").trim();
  if (!text) return null;
  const uri = uriFrom(text);
  if (uri) return `play-uri ${uri}`;
  const own = (await library()).find((entry) => names(entry, kind, settings));
  if (own) return `play-uri ${own.uri}`;
  return `play-search ${kind} ${text.replace(/\s+/g, " ").slice(0, 200)}`;
}
