import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
import { cell, group, logo, mix, pixel, range, text, wrap } from './svg.mjs';

// Five-bit rows, top to bottom.
const letters = {
  a:[0,0,14,1,15,17,15], b:[16,16,30,17,17,17,30], c:[0,0,15,16,16,16,15],
  d:[1,1,15,17,17,17,15], e:[0,0,14,17,31,16,15], f:[6,9,8,30,8,8,8],
  g:[0,14,17,17,15,1,14], h:[16,16,30,17,17,17,17], i:[4,0,12,4,4,4,14],
  j:[2,0,6,2,2,18,12], k:[16,16,17,18,28,18,17], l:[12,4,4,4,4,4,3],
  m:[0,0,26,21,21,21,21], n:[0,0,30,17,17,17,17], o:[0,0,14,17,17,17,14],
  p:[0,30,17,17,30,16,16], q:[0,15,17,17,15,1,1], r:[0,0,22,25,16,16,16],
  s:[0,0,15,16,14,1,30], t:[8,8,30,8,8,9,6], u:[0,0,17,17,17,19,13],
  v:[0,0,17,17,17,10,4], w:[0,0,17,17,21,21,10], x:[0,0,17,10,4,10,17],
  y:[0,17,17,17,15,1,14], z:[0,0,31,2,4,8,31], ' ':[0,0,0,0,0,0,0],
  0:[14,17,19,21,25,17,14], 1:[4,12,4,4,4,4,14], 2:[14,17,1,2,4,8,31],
  3:[30,1,1,14,1,1,30], 4:[2,6,10,18,31,2,2], 5:[31,16,16,30,1,1,30],
  6:[14,16,16,30,17,17,14], 7:[31,1,2,4,8,8,8], 8:[14,17,17,14,17,17,14],
  9:[14,17,17,15,1,1,14], '-':[0,0,0,31,0,0,0], '_':[0,0,0,0,0,0,31]
};

export async function readPhoto({ file, crop, outline }) {
  const image = sharp(fileURLToPath(new URL(`../${file}`, import.meta.url)));
  const { width, height } = await image.metadata();
  if (outline) {
    // Mask in source pixels before downsampling, so the chair doesn't become facial detail.
    const mask = `<svg width="${width}" height="${height}"><polygon points="${outline.join(' ')}" fill="white"/></svg>`;
    image.composite([{ input: Buffer.from(mask), blend: 'dest-in' }]);
  }
  const source = sharp(await image.png().toBuffer());
  if (crop) source.extract(crop);
  return source.resize(40, 40).sharpen({ sigma: .8 }).ensureAlpha().raw().toBuffer();
}

function portrait(c, data) {
  const [empty, pale, medium, red, full] = c.squares;
  const tones = c.dark
    ? [empty, pale, medium, red, full, mix(full, c.text, .45), mix(full, c.text, .86)]
    : [mix(full, c.text, .78), full, mix(full, red, .66), mix(red, medium, .5), medium, pale, mix(pale, c.card, .65)];
  return range(1600, i => {
    const x = i % 40, y = Math.floor(i / 40);
    const [r, g, b, a] = data.subarray(i * 4, i * 4 + 4);
    const level = Math.max(0, Math.min(6, Math.floor((r * .25 + g * .65 + b * .1 - 10) / 34)));
    const shade = a < 128 ? empty : tones[level];
    return cell(32 + x*9, 31 + y*9, 8, shade, (x+y)*12 + i*17 % 91);
  });
}

function wordmark(c, name) {
  const cols = Math.max(39, name.length*6 + 3);
  const pitch = Math.floor(819 / cols);
  const left = Math.round(837 - cols*pitch/2);
  const top = Math.round(149 - pitch*5.5);
  let seed = 7843;
  return range(cols, x => range(11, y => {
    const col = x - Math.floor((cols - name.length*6 + 1)/2);
    const glyph = letters[name[Math.floor(col/6)]];
    const lit = col >= 0 && col%6 < 5 && (glyph?.[y-2] & (16 >> (col % 6)));
    const px = left + x*pitch, py = top + y*pitch;
    seed = seed * 16807 % 2147483647;
    const n = seed % 100;
    const tint = n < 62 ? 0 : n < 87 ? 1 : n < 97 ? 2 : 3;
    const shade = mix(c.squares[0], c.squares[tint], c.dark ? .46 : .44);
    const plain = cell(px, py, pitch-3, shade, (x+y)*7 + n);
    return plain + (lit ? cell(px, py, pitch-3, c.accent, 520 + x*30 + y*9, 'light') : '');
  }));
}

export function header(c, config, photo) {
  const { name, role, location, username } = config;
  const lines = wrap(role, 822, 23);
  const handleX = 430 + location.length * 13 + 102;
  return portrait(c, photo) + wordmark(c, name.toLowerCase()) +
    group('rise', 890, lines.map((line, i) =>
      text(430, 316 - (lines.length-1-i)*29, line, 23, c.text, 600)).join('')) +
    pixel('pin', 432, 351, 3, c.accent, 1020) +
    group('rise', 1050, text(469, 372, location, 22, c.secondary, 500) +
      logo('github', handleX, 350, 25, c.accent) +
      text(handleX+39, 372, `@${username}`, 22, c.secondary, 500));
}
