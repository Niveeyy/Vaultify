// Key pictures, drawn as SVG so they stay sharp on every Stream Deck. The
// symbols are the ones Vaultify uses, from Lucide (see imgs/LICENSE.txt), on
// its 24-unit grid. Stream Deck draws SVG with Qt, which knows the basics
// only: every colour is written out, and there are no masks or filters.

const SPEAKER =
  "M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z";
const LOOP = ["M17 2l4 4-4 4", "M3 11v-1a4 4 0 0 1 4-4h14", "M7 22l-4-4 4-4", "M21 13v1a4 4 0 0 1-4 4H3"];
const HEART =
  "M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5";
const NEAR = "M16 9a5 5 0 0 1 0 6";

/** `fill` paths are solid, `line` paths are drawn as strokes. */
const GLYPHS = {
  play: { fill: ["M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"] },
  pause: { fill: ["M6 3h3a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z", "M15 3h3a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"] },
  next: { fill: ["M6.029 4.285A2 2 0 0 0 3 6v12a2 2 0 0 0 3.029 1.715l9.997-5.998a2 2 0 0 0 .003-3.432z"], line: ["M21 4v16"] },
  previous: { fill: ["M17.971 4.285A2 2 0 0 1 21 6v12a2 2 0 0 1-3.029 1.715l-9.997-5.998a2 2 0 0 1-.003-3.432z"], line: ["M3 20V4"] },
  "volume-up": { fill: [SPEAKER], line: [NEAR, "M19.364 18.364a9 9 0 0 0 0-12.728"] },
  "volume-down": { fill: [SPEAKER], line: [NEAR] },
  mute: { fill: [SPEAKER], line: ["M22 9l-6 6", "M16 9l6 6"] },
  shuffle: { line: ["M18 14l4 4-4 4", "M18 2l4 4-4 4", "M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22", "M2 6h1.972a4 4 0 0 1 3.6 2.2", "M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45"] },
  repeat: { line: LOOP },
  "repeat-one": { line: [...LOOP, "M11 10h1v4"] },
  like: { line: [HEART] },
  liked: { fill: [HEART] },
  artist: { line: ["M12 3a5 5 0 1 1 0 10a5 5 0 1 1 0-10z", "M20 21a8 8 0 0 0-16 0"] },
  playlist: { line: ["M16 5H3", "M11 12H3", "M11 19H3", "M21 16V5", "M18 13a3 3 0 1 1 0 6a3 3 0 1 1 0-6z"] },
  sleep: { line: ["M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"] },
};

/** A symbol `size` wide around a middle point. */
function symbol(name, x, y, size, colour) {
  const { fill = [], line = [] } = GLYPHS[name];
  const scale = size / 24;
  const stroke = `stroke="${colour}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`;
  return (
    `<g transform="translate(${x - size / 2} ${y - size / 2}) scale(${scale})">` +
    fill.map((d) => `<path d="${d}" fill="${colour}" ${stroke}/>`).join("") +
    line.map((d) => `<path d="${d}" fill="none" ${stroke}/>`).join("") +
    "</g>"
  );
}

const svg = (body) =>
  '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="144" height="144" viewBox="0 0 144 144">' +
  `${body}</svg>`;

const gradient = (stops) =>
  '<defs><linearGradient id="bg" gradientUnits="userSpaceOnUse" x1="10" y1="0" x2="134" y2="144">' +
  stops.map(([at, colour]) => `<stop offset="${at}" stop-color="${colour}"/>`).join("") +
  '</linearGradient></defs><rect x="0" y="0" width="144" height="144" fill="url(#bg)"/>';

/** The logo's colours for what is on, and their dark end for the rest. */
const LIT = gradient([[0, "#f0149a"], [0.55, "#a80d7e"], [1, "#5a0a52"]]);
const DARK = gradient([[0, "#33102f"], [0.6, "#1a0918"], [1, "#0d060d"]]);

const picture = (image) =>
  `<image x="0" y="0" width="144" height="144" preserveAspectRatio="xMidYMid slice" xlink:href="${image}"/>`;
const shade = (opacity) =>
  `<rect x="0" y="0" width="144" height="144" fill="#000000" fill-opacity="${opacity}"/>`;

/**
 * A key with a symbol: `lit` when what it stands for is on, `dim` when there
 * is nothing to control, with an optional short `label` below.
 */
export function key(glyph, { lit = false, dim = false, label = "" } = {}) {
  const colour = dim ? "#8d7489" : "#ffffff";
  const text = label
    ? `<text x="72" y="126" font-family="Arial" font-size="26" font-weight="bold" text-anchor="middle" fill="${colour}">${label}</text>`
    : "";
  return svg((lit ? LIT : DARK) + symbol(glyph, 72, label ? 60 : 72, label ? 66 : 76, colour) + text);
}

/** The play key over the song's cover: clear while it plays, dark when paused. */
export function coverKey(cover, playing) {
  if (!playing) return svg(picture(cover) + shade(0.5) + symbol("play", 74, 72, 70, "#ffffff"));
  return svg(
    picture(cover) +
      '<circle cx="115" cy="115" r="21" fill="#000000" fill-opacity="0.65"/>' +
      symbol("pause", 115, 115, 22, "#ffffff"),
  );
}

/** An artist's or playlist's own picture, darker at the foot for the name. */
export function pictureKey(image) {
  return svg(
    '<defs><linearGradient id="foot" gradientUnits="userSpaceOnUse" x1="0" y1="64" x2="0" y2="144">' +
      '<stop offset="0" stop-color="#000000" stop-opacity="0"/><stop offset="1" stop-color="#000000" stop-opacity="0.8"/>' +
      `</linearGradient></defs>${picture(image)}<rect x="0" y="64" width="144" height="80" fill="url(#foot)"/>`,
  );
}

/** The bare white symbol, for the action list and the dial. */
export function glyph(name, size = 20) {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24">` +
    `${symbol(name, 12, 12, 22, "#ffffff")}</svg>`
  );
}

export const dataUri = (text) => `data:image/svg+xml;base64,${Buffer.from(text).toString("base64")}`;

/** Breaks a name into up to two short lines, which Stream Deck does not do. */
export function wrap(name, width = 10, lines = 2) {
  const rows = [""];
  for (const word of name.trim().split(/\s+/)) {
    const row = rows.at(-1);
    if (!row) rows[rows.length - 1] = word;
    else if (row.length + 1 + word.length <= width) rows[rows.length - 1] = `${row} ${word}`;
    else rows.push(word);
  }
  const shown = rows.slice(0, lines).map((row) => (row.length > width ? `${row.slice(0, width - 1)}…` : row));
  if (rows.length > lines && !shown[lines - 1].endsWith("…")) shown[lines - 1] += "…";
  return shown.join("\n");
}
