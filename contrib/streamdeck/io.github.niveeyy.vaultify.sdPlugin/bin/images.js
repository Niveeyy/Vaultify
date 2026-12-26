// Key pictures, drawn as SVG so they stay sharp on every Stream Deck.

const PLAY = '<path d="M56 44v56l46-28z"/>';
const PAUSE = '<rect x="48" y="44" width="16" height="56" rx="5"/><rect x="80" y="44" width="16" height="56" rx="5"/>';
const LOOP =
  '<g fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" stroke-linejoin="round">' +
  '<path d="M38 70V62a14 14 0 0 1 14-14h52M92 34l14 14-14 14"/>' +
  '<path d="M106 74v8a14 14 0 0 1-14 14H40M52 110 38 96l14-14"/></g>';
const SPEAKER = '<path d="M30 60h16l22-18v60L46 84H30z"/>';
const stroke = (d) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round"/>`;
const GLYPHS = {
  play: PLAY,
  pause: PAUSE,
  repeat: LOOP,
  "volume-up": SPEAKER + stroke("M84 72h32M100 56v32"),
  "volume-down": SPEAKER + stroke("M84 72h32"),
  mute: SPEAKER + stroke("M86 58l28 28M114 58l-28 28"),
  volume: SPEAKER + stroke("M82 58a20 20 0 0 1 0 28M96 46a37 37 0 0 1 0 52"),
  artist: '<circle cx="72" cy="50" r="19"/><path d="M36 104c0-20 16-30 36-30s36 10 36 30z"/>',
  playlist:
    stroke("M32 48h52M32 68h52M32 88h30") +
    '<circle cx="82" cy="98" r="11"/>' +
    stroke("M89 98V52l20 8"),
};

const BACKGROUND =
  '<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8d0a72"/>' +
  '<stop offset="0.7" stop-color="#22051f"/><stop offset="1" stop-color="#08040a"/></linearGradient></defs>' +
  '<rect width="144" height="144" fill="url(#bg)"/>';

/**
 * A key: `glyph` over the app's gradient, or over the cover when there is
 * one. `dim` greys the glyph out, `badge` puts a short text in the corner.
 */
export function key(glyph, { cover = "", dim = false, badge = "" } = {}) {
  const back = cover
    ? `<image width="144" height="144" preserveAspectRatio="xMidYMid slice" xlink:href="${cover}" href="${cover}"/>` +
      '<rect width="144" height="144" fill="#000000" fill-opacity="0.4"/>'
    : BACKGROUND;
  const colour = dim ? "#a58aa0" : "#ffffff";
  const corner = badge
    ? `<circle cx="112" cy="110" r="19" fill="#f0149a"/><text x="112" y="119" font-family="Arial" font-size="26" font-weight="bold" text-anchor="middle" fill="#ffffff">${badge}</text>`
    : "";
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="144" height="144" viewBox="0 0 144 144">' +
    `${back}<g fill="${colour}" color="${colour}">${GLYPHS[glyph]}</g>${corner}</svg>`
  );
}

/** The bare white glyph, for the action list. */
export function glyph(name) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="20 20 104 104"><g fill="#ffffff" color="#ffffff">${GLYPHS[name]}</g></svg>`;
}

export const dataUri = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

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
