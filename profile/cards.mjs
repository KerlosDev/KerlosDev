import { createHash } from 'node:crypto';
import { box, cell, group, heading, logo, mix, motion, pixel, range, text, wrap } from './svg.mjs';
import { date } from './data.mjs';

export function about(c, entries) {
  let body = heading(c, 1280, 'prompt', 'git log --graph');
  let y = 122;
  const month = date(Date.now());
  const positions = [];
  for (const [i, entry] of entries.entries()) {
    const { type, message } = entry;
    const when = { current: month, 'to-date': `By ${month}` }[entry.date] ?? entry.date;
    const hash = createHash('sha1').update(`${type}: ${message}`).digest('hex').slice(0, 7);
    const delay = 160 + i*350;
    const prefix = `${i === 0 ? '(HEAD -> main) ' : ''}${type}: `;
    const lines = wrap(message, 1000, 21, prefix.length);
    const x = i === 1 ? 81 : 51;
    positions.push([x, y-8]);
    body += cell(x-9, y-17, 18, i === 1 ? c.squares[2] : c.accent, delay) +
      group('rise', delay+85,
        text(112, y, hash, 22, c.accent, 650) +
        text(112, y+32, when, 17, c.secondary) +
        text(245, y, prefix.trim(), 21, c.accent, 750) +
        lines.map((line, j) => text(j ? 245 : 245 + prefix.length*12.6, y+j*32, line, 21, c.text)).join(''));
    y += lines.length*32 + 37;
  }
  let graph = '';
  positions.slice(1).forEach(([x, bottom], i) => {
    const [, top] = positions[i];
    const fork = i === 0 ? `M51 ${top+23} l30 30 V${bottom}` :
      i === 1 ? `M81 ${top} V${bottom-53} l-30 30` : '';
    graph += `<path d="M51 ${top} V${bottom} ${fork}" stroke="${c.squares[2]}" stroke-width="4" fill="none" ${motion('draw', i*350+230)}/>`;
  });
  return { height: y-26, body: graph + body };
}

export function stack(c, tools) {
  let body = heading(c, 1280, 'stack', 'tech stack');
  for (const [i, [label, slug]] of tools.entries()) {
    const x = 36 + i%8 * 153, y = 94 + Math.floor(i/8) * 153;
    body += group('flip', i*85,
      box(x, y, 137, 137, mix(c.card, c.squares[0], .52), 13, `stroke="${c.border}" stroke-width="1.5"`) +
      logo(slug, x+43, y+24, 51, c.text) +
      text(x+68.5, y+111, label, Math.min(20, Math.floor(204/label.length)), c.text, 550, 'middle'));
  }
  return { body, height: 94 + Math.ceil(tools.length/8)*153 + 20 };
}

export function project(c, item, i, height) {
  const lines = wrap(item.description, 558, 21);
  let body = pixel(item.icon, 36, 34, 5, c.accent) +
    group('rise', 140, text(103, 67, item.name, Math.min(30, 640/item.name.length), c.text, 700) +
      text(538, 64, String(i+1).padStart(2, '0'), 21, c.secondary, 500, 'end')) +
    pixel('arrow', 565, 42, 4, c.accent, 250) +
    group('rise', 400, lines.map((line, n) => text(36, 121+n*31, line, 21, c.text)).join(''));
  const y = height - 45;
  body += group('pop', 620, `<circle cx="44" cy="${y-7}" r="8" fill="${c.accent}"/>`) +
    group('rise', 650, text(63, y, item.language, 19, c.secondary, 550));
  let x = 94 + item.language.length * 11.4;
  item.tags.forEach((tag, j) => {
    const w = Math.ceil(tag.length*10.8)+24;
    body += group('rise', 740 + j*135, box(x, y-27, w, 40, c.squares[0], 7) +
      text(x+w/2, y, tag, 18, c.secondary, 550, 'middle'));
    x += w + 10;
  });
  return body;
}

export function link(c, { name, icon }) {
  return group('flip', 50, logo(icon, 32, 33, 34, c.text)) +
    group('rise', 200, text(88, 59, name, 25, c.text, 650)) + pixel('arrow', 246, 39, 3, c.accent, 300);
}

export function footer(c) {
  return pixel('prompt', 38, 43, 4, c.accent) +
    text(87, 65, 'git push origin main', 23, c.text, 600) +
    range(26, i => cell(404+i*20, 48, 15, c.squares[0]) +
      cell(404+i*20, 48, 15, c.squares[Math.min(4, 1 + Math.floor(i/7))], i*60)) +
    group('done', 1840, text(1242, 65, 'Everything up-to-date', 22, c.accent, 650, 'end'));
}
