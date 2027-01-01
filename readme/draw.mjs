// Drawing helpers for the pictures in the README. Text becomes paths, because GitHub shows no other fonts.
import { readFileSync } from 'node:fs';
import * as module from 'opentype.js';

const opentype = module.default ?? module;
const read = (name) => readFileSync(new URL(name, import.meta.url));
const load = (name) => {
  const { buffer, byteOffset, byteLength } = read(`fonts/${name}.ttf`);
  return opentype.parse(buffer.slice(byteOffset, byteOffset + byteLength));
};
const fonts = { display: load('display'), text: load('text') };

export const colors = { ink: '#140c13', aqua: '#74ddd0' };
export const escape = (text) => text.replace(/[&<>"']/g, (sign) => `&#${sign.charCodeAt(0)};`);

// Moves letters a little closer together in the display font, like on the website.
const spacing = (font, size) => (font === 'display' ? -0.03 * size : 0);
// A letter the font does not have would be an empty box.
const known = (font, text) => [...text].filter((sign) => sign === ' ' || fonts[font].charToGlyphIndex(sign) > 0).join('');
export const width = (font, text, size) => fonts[font].getAdvanceWidth(known(font, text), size) + spacing(font, size) * [...known(font, text)].length;

export function text(font, content, x, y, size, fill) {
  let paths = '';
  for (const sign of known(font, content)) {
    paths += fonts[font].getPath(sign, x, y, size).toPathData(1);
    x += fonts[font].getAdvanceWidth(sign, size) + spacing(font, size);
  }
  return `<path fill="${fill}" d="${paths}"/>`;
}

// Breaks a title into lines. Takes the largest size that fits and cuts the title only if none does.
export function fit(font, title, { sizes, room, lines: most }) {
  const wrap = (size) => {
    const lines = [''];
    for (const word of known(font, title).split(/\s+/).filter(Boolean)) {
      const longer = `${lines.at(-1)} ${word}`.trim();
      if (!lines.at(-1) || width(font, longer, size) <= room) lines[lines.length - 1] = longer;
      else lines.push(word);
    }
    return lines;
  };
  for (const size of sizes) {
    const lines = wrap(size);
    if (lines.length <= most && lines.every((line) => width(font, line, size) <= room)) return { size, lines };
  }
  const size = sizes.at(-1);
  const all = wrap(size);
  const lines = all.slice(0, most).map((line, index) => {
    const isCut = (index === most - 1 && all.length > most) || width(font, line, size) > room;
    if (!isCut) return line;
    while (line && width(font, `${line}…`, size) > room) line = line.slice(0, -1);
    return `${line.trimEnd()}…`;
  });
  return { size, lines };
}

const sticker = (name, x, y, size, angle) => {
  const svg = read(`images/${name}.svg`).toString().trim();
  return `<g transform="translate(${x} ${y}) rotate(${angle} ${size / 2} ${size / 2})">${svg.replace('<svg ', `<svg width="${size}" height="${size}" overflow="visible" filter="url(#lift)" `)}</g>`;
};

// A tilted card with a white border and a sticker in the corner.
export function card({ title, size: [w, h], angle, color, content, corner }) {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escape(title)}">`,
    '<defs><filter id="lift" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#140c13" flood-opacity=".38"/></filter></defs>',
    `<g filter="url(#lift)"><g transform="rotate(${angle} ${w / 2} ${h / 2})"><rect x="14" y="20" width="${w - 28}" height="${h - 46}" rx="20" fill="${color}" stroke="#fff" stroke-width="5"/>${content}</g></g>`,
    corner ? sticker(corner.name, corner.x, corner.y, corner.size, 9) : '',
    '</svg>\n',
  ].join('');
}
