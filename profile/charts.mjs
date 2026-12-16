import { box, cell, group, heading, mix, range, text } from './svg.mjs';
import { date, level, number, percentages, streaks } from './data.mjs';

export function stats(c, data) {
  let body = heading(c, 630, 'stats', data.sample ? 'github stats' : 'public github stats', data.sample);
  const values = [data.commits, data.prs, data.issues, data.stars, data.repos];
  const labels = ['Commits', 'PRs', 'Issues', 'Stars', 'Repos'];
  const max = Math.log1p(Math.max(1, ...values));
  for (const [i, value] of values.entries()) {
    const rows = Math.ceil(Math.log1p(value) / max * 10);
    const x = 87 + i*114;
    body += group('rise', 280+i*110+rows*69,
      text(x, 319 - rows*20, number(value), 25, c.text, 700, 'middle')) +
      text(x, 372, labels[i], 21, c.secondary, 500, 'middle');
    body += range(rows, row => range(4, col => {
      const color = c.squares[Math.floor(3 * row / rows) + 2];
      return cell(x-38+col*20, 316-row*20, 16, color, row*69 + col*28 + i*108, 'drop');
    }));
  }
  return body;
}

export function languages(c, data) {
  let body = heading(c, 630, 'code', 'languages', data.sample);
  const parts = percentages(data.languages);
  const [, pale, mid, red, strong] = c.squares;
  const colors = [red, mid, strong, c.secondary, pale, mix(c.text, c.secondary, .3)];
  const cells = parts.flatMap((p, i) => Array(p.count).fill(colors[i]));
  body += range(100, i => cell(38+i%10*27, 102+Math.floor(i/10)*27, 23,
    cells[i] ?? c.squares[0], i*15));
  if (!parts.length) return body + text(348, 244, 'No language data', 22, c.secondary);
  const gap = Math.min(54, 235/(parts.length-1 || 1));
  let offset = 0;
  for (const [i, { name, count }] of parts.entries()) {
    const y = Math.round(241 + (i - (parts.length-1)/2)*gap);
    body += cell(340, y-15, 17, colors[i], offset*15) +
      group('rise', offset*15, text(372, y, name, Math.min(21, 255/name.length), c.text, 500) +
        text(594, y, count+'%', 21, c.secondary, 600, 'end'));
    offset += count;
  }
  return body;
}

function interval(days) {
  if (!days.length) return 'No active days';
  const fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' });
  return fmt.formatRange(new Date(days[0].date), new Date(days.at(-1).date)).replaceAll('\u2009', ' ');
}

export function streak(c, data) {
  const { days } = data;
  const { current, longest } = streaks(days);
  const first = new Date(days[0].date).getUTCDay();
  const highlight = new Map(longest.map((d, i) => [d.date, i]));
  let body = heading(c, 1280, 'flame', 'contribution streak', data.sample);
  let prevLabel = -4;
  for (const [i, day] of days.entries()) {
    const week = Math.floor((first + i)/7);
    const x = 86 + week*15, y = 142 + ((first+i)%7)*15;
    if ((day.date.endsWith('-01') || (i === 0 && Number(day.date.slice(-2)) <= 10)) && week-prevLabel >= 3 && week <= 50) {
      body += text(x, 120, date(day.date, {month:'short'}), 17, c.secondary);
      prevLabel = week;
    }
    body += cell(x, y, 12, c.squares[level(day)], week*18 + i%7*23);
    if (highlight.has(day.date)) {
      const delay = 1280 + 1470*highlight.get(day.date)/longest.length;
      body += group('streak', delay, box(x, y, 12, 12, c.accent, 2, `stroke="${c.text}" stroke-width="1.5"`));
    }
  }
  for (const [i, name] of ['Mon','Wed','Fri'].entries()) {
    body += text(37, 169 + 30*i, name, 17, c.secondary);
  }
  body += box(86, 279, 14, 14, c.accent, 2, `stroke="${c.text}" stroke-width="1.5"`) +
    text(114, 293, 'Longest streak', 18, c.secondary) +
    text(662, 293, 'Less', 18, c.secondary) +
    range(5, i => cell(719 + i*20, 279, 15, c.squares[i], 400+i*100)) +
    text(830, 293, 'More', 18, c.secondary);
  const metrics = [
    [number(data.total), 'contributions', days],
    [number(current.length), `day${current.length === 1 ? '' : 's'} current`, current],
    [number(longest.length), `day${longest.length === 1 ? '' : 's'} longest`, longest]
  ];
  for (const [i, [value, label, span]] of metrics.entries()) {
    const y = 120+i*82;
    body += group('rise', 320+i*360,
      text(934, y, value, 27, c.accent, 750) +
      text(949 + value.length*16.2, y, label, 21, c.text, 550) +
      text(934, y+28, interval(span), 17, c.secondary));
  }
  return body;
}
