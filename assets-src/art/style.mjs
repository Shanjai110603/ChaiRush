// Shared drawing rules. One outline, one light from the top left, flat colour with one shade.
export const INK = '#3b2430';
export const OUTLINE = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;

export const svg = (x, y, w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}">${body.replace(/\s*\n\s*/g, '')}</svg>\n`;

const attrs = (extra) => (extra ? ' ' + extra : '');
export const path = (d, fill, extra = OUTLINE) => `<path d="${d}" fill="${fill}"${attrs(extra)}/>`;
export const line = (d, width = 5, colour = INK) =>
  `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const circle = (x, y, r, fill, extra = OUTLINE) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${attrs(extra)}/>`;
export const oval = (x, y, rx, ry, fill, extra = OUTLINE) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"${attrs(extra)}/>`;
export const rect = (x, y, w, h, r, fill, extra = OUTLINE) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${attrs(extra)}/>`;
export const move = (x, y, body, scale = 1) => `<g transform="translate(${x} ${y}) scale(${scale})">${body}</g>`;
export const times = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
export const shine = (d, opacity = 0.35) => path(d, '#fff', `opacity="${opacity}"`);
export const shade = (d, opacity = 0.16) => path(d, INK, `opacity="${opacity}"`);
