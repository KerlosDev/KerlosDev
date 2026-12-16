import { readFile } from 'node:fs/promises';
import * as icons from 'simple-icons';
import subsetFont from 'subset-font';

const font = await readFile(new URL('../node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2', import.meta.url));
const subsets = new Map();
const logos = new Map(Object.values(icons).map(icon => [icon.slug, icon.path]));
export const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
export const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
export const motion = (name, delay) => `class="${name}" style="animation-delay:${Math.round(delay)}ms"`;
export const group = (name, delay, body) => `<g ${motion(name, delay)}>${body}</g>`;
export const box = (x, y, w, h, fill, r = 0, attrs = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${attrs}/>`;
export const cell = (x, y, size, color, delay, effect = 'pop') =>
  box(x, y, size, size, color, Math.max(1, Math.round(size * .16)), delay == null ? '' : motion(effect, delay));
export const text = (x, y, content, size, fill, weight = 450, anchor = 'start') =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${escape(content)}</text>`;

export function mix(a, b, t) {
  const rgb = hex => hex.slice(1).match(/../g).map(h => parseInt(h, 16));
  const dest = rgb(b);
  return '#' + rgb(a).map((v, i) => Math.round(v + (dest[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

export function wrap(value, width, size, indent = 0) {
  const limit = Math.floor(width / (.6 * size));
  const lines = [''];
  for (const word of value.split(/\s+/)) {
    const next = (lines.at(-1) + ' ' + word).trim();
    if (next.length + (lines.length === 1 ? indent : 0) > limit) lines.push(word);
    else lines[lines.length - 1] = next;
  }
  return lines;
}

export function logo(slug, x, y, size, color) {
  const path = logos.get(slug);
  const line = slug === 'linkedin'
    ? 'M3 9v12M3 3v1M9 21V9m0 5a6 6 0 0 1 12 0v7'
    : 'M8 6l-6 6 6 6m8 0 6-6-6-6M14 3l-4 18';
  return `<path transform="translate(${x} ${y}) scale(${size / 24})" ` +
    (path ? `fill="${color}" d="${path}"/>` :
      `fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" d="${line}"/>`);
}

const patterns = {
  prompt: ['#......','.#.....','..#....','...#...','..#....','.#.....','#...###'],
  stack: ['...#...','..###..','.#####.','#######','.......','.#####.','.......','..###..'],
  stats: ['.....##','.....##','..##.##','..##.##','#.##.##','#.##.##','#.##.##'],
  code: ['....#..','...#...','.#.#.#.','#..#..#','.#.#.#.','...#...','..#....'],
  flame: ['...#...','...##..','..###.#','.#.####','##.####','###.###','##...##','.##.##.','..###..'],
  folder: ['###....','#######','#.....#','#.....#','#.....#','#######'],
  pin: ['..###..','.#####.','##...##','##...##','##...##','.#####.','..###..','...#...'],
  arrow: ['#######','.....##','....#.#','...#..#','..#...#','.#....#','#.....#'],
  book: ['###...###','#..#.#..#','#...#...#','#...#...#','#...#...#','#...#...#','####.####','....#....'],
  flask: ['..#####..','...#.#...','...#.#...','...#.#...','..#...#..','.#######.','.#..#..#.','#.#.....#','#########'],
  bulb: ['...###...','..#...#..','.#.....#.','.#..#..#.','..#.#.#..','...###...','.........','...###...','....#....'],
  calendar: ['..#...#..','#########','#.......#','#########','#.......#','#.#.#.#.#','#.......#','#.#.#...#','#########']
};

export function pixel(key, x, y, pitch, color, delay = 0) {
  return (patterns[key] ?? patterns.code).map((row, j) =>
    range(row.length, i => row[i] === '#' ? cell(x + i*pitch, y + j*pitch, pitch, color, delay + (i+j)*26) : '')
  ).join('');
}

export function heading(c, width, icon, title, sample = false) {
  return pixel(icon, 38, 36, 4, c.accent) + text(86, 60, title, 30, c.text, 700) +
    (sample ? text(width - 36, 58, 'Sample data', 18, c.secondary, 500, 'end') :
      range(3, i => cell(width-102 + i*24, 42, 16, c.squares[i+1], i * 120)));
}

// Staggered elements reserve the end of the cycle for the next wave.
function styles(c, fontData) {
  return `
@font-face{font-family:'JetBrains Mono';src:url(data:font/woff2;base64,${fontData}) format('woff2');font-weight:100 800}
text{font-family:'JetBrains Mono',monospace;font-variant-ligatures:none}
svg:target *{animation:none!important}
@media (prefers-reduced-motion:no-preference){
  .pop,.rise,.drop,.flip,.draw,.light,.streak,.done{
    transform-box:fill-box;transform-origin:center;
    animation:pop 12s cubic-bezier(.22,1,.36,1) infinite both
  }
  .rise{animation-name:rise}
  .drop{animation-name:drop}
  .flip{animation-name:flip}
  .draw{animation-name:draw;transform-origin:top}
  .light{animation-name:light}
  .streak{animation-name:streak}
  .done{animation-name:done}
  @keyframes pop{0%,89%,100%{opacity:0;transform:scale(.2)}2%{opacity:1;transform:scale(1.12)}3%,84%{opacity:1;transform:scale(1)}}
  @keyframes rise{0%,89%,100%{opacity:0;transform:translateY(8px)}4%,85%{opacity:1;transform:none}}
  @keyframes drop{0%,88%,100%{opacity:0;transform:translateY(-40px)}3%,84%{opacity:1;transform:none}}
  @keyframes flip{0%,88%,100%{opacity:0;transform:perspective(500px) rotateY(90deg)}5%,83%{opacity:1;transform:none}}
  @keyframes draw{0%,88%,100%{transform:scaleY(0)}4%,85%{transform:scaleY(1)}}
  @keyframes light{
    0%,85%,100%{opacity:0;transform:scale(.4)}
    2%{opacity:1;transform:scale(1.1)}
    3%,10%,16%,82%{opacity:1;transform:scale(1);fill:${c.accent}}
    12%{fill:${mix(c.accent, '#ffffff', .65)}}
  }
  @keyframes streak{0%,75%,100%{opacity:0;transform:scale(.5)}2%{opacity:1;transform:scale(1.3)}3%,72%{opacity:1;transform:scale(1)}}
  @keyframes done{0%,81%,100%{opacity:0}3%,78%{opacity:1}}
}`;
}

export async function svg(c, width, height, body, title) {
  const characters = [...body.matchAll(/<text [^>]*>(.*?)<\/text>/g)].map(m => m[1]).join('')
    .replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
  const glyphs = [...new Set(characters)].sort().join('');
  if (!subsets.has(glyphs)) {
    const buf = await subsetFont(font, glyphs, { targetFormat: 'woff2', keepFeatures: [], noHinting: true });
    subsets.set(glyphs, buf.toString('base64'));
  }
  return `<svg id="still" xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
<title>${escape(title)}</title>
<style>${styles(c, subsets.get(glyphs))}</style>
${box(1, 1, width-2, height-2, c.card, 20, `stroke="${c.border}" stroke-width="2"`)}
${body}
</svg>\n`;
}
