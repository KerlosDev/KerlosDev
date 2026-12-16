import { createHash } from 'node:crypto';
import { mkdir, readdir, unlink, writeFile } from 'node:fs/promises';
import config from './config.json' with { type: 'json' };
import { header, readPhoto } from './header.mjs';
import { about, footer, link, project, stack } from './cards.mjs';
import { languages, stats, streak } from './charts.mjs';
import { loadData, number, percentages, streaks } from './data.mjs';
import { escape, heading, svg, wrap } from './svg.mjs';

const [photo, data] = await Promise.all([readPhoto(config.photo), loadData(config.username)]);
const sample = data.sample ? 'Sample data: ' : '';
const count = (value, label) => `${number(value)} ${label}${value === 1 ? '' : 's'}`;
const { current, longest } = streaks(data.days);
const projectHeight = 183 + Math.max(...config.projects.map(p => wrap(p.description, 558, 21).length))*31;
const cards = new URL('cards/', import.meta.url);
await mkdir(cards, { recursive: true });

// Give each revision a distinct image path, even when a project keeps its slot.
function versioned(id, details) {
  const hash = createHash('sha256').update(JSON.stringify(details)).digest('hex').slice(0, 12);
  return `${id}-${hash}`;
}

function layout(c) {
  return [
    [{ id: 'header', height: 420, body: header(c, config, photo),
      alt: `${config.name} — ${config.role} ${config.location}` }],
    [{ id: versioned('about', config.about), ...about(c, config.about),
      alt: config.about.map(a => `${a.type}: ${a.message}`).join(' ') }],
    [{ id: 'stack', ...stack(c, config.stack), alt: 'Tech stack: ' + config.stack.map(t => t[0]).join(', ') }],
    [
      { id: 'stats', height: 412, body: stats(c, data),
        alt: `${sample}Public GitHub activity: ${count(data.commits, 'commit')}, ${count(data.prs, 'PR')} and ${count(data.issues, 'issue')} in the past year. ${count(data.stars, 'star')} on ${count(data.repos, 'public repo')}.` },
      { id: 'languages', height: 412, body: languages(c, data),
        alt: `${sample}Languages: ` + (percentages(data.languages).map(p => `${p.name} ${p.count}%`).join(', ') || 'no language data') }
    ],
    [{ id: 'streak', height: 350, body: streak(c, data),
      alt: `${sample}${number(data.total)} contributions from ${data.days[0].date} to ${data.days.at(-1).date}. Current streak: ${current.length} days. Longest: ${longest.length} days.` }],
    [{ id: 'projects', height: 100, body: heading(c, 1280, 'folder', 'selected projects'), alt: 'Selected projects' }],
    ...[0,2].map(start => config.projects.slice(start, start+2).map((p, j) => ({
      id: versioned(`project-${start+j+1}`, p), height: projectHeight, body: project(c, p, start+j, projectHeight),
      alt: `${p.title}: ${p.description} ${p.language} · ${p.tags.join(' · ')}`, url: p.url
    }))),
    config.links.map(l => ({
      id: `link-${l.icon}`, height: 100, body: link(c, l), alt: `${l.name}: ${l.url.replace('mailto:', '')}`, url: l.url
    })),
    [{ id: 'footer', height: 110, body: footer(c), alt: 'git push origin main — Everything up-to-date' }]
  ];
}

function picture({ id, alt, url }, percent) {
  const path = `profile/cards/${id}`;
  // Some browsers apply the page's motion preference only to the picture, not the embedded SVG.
  const reduce = '(prefers-reduced-motion: reduce)';
  const dark = '(prefers-color-scheme: dark)';
  const image = `<picture><source media="${reduce} and ${dark}" srcset="${path}-dark.svg#still"><source media="${reduce}" srcset="${path}-light.svg#still"><source media="${dark}" srcset="${path}-dark.svg"><img src="${path}-light.svg" width="${percent}%" alt="${escape(alt)}"></picture>`;
  return url ? `<a href="${escape(url)}">${image}</a>` : image;
}

const sizes = { 1: [1280, 100], 2: [630, 49], 4: [300, 23] };
const generated = new Set();
for (const [mode, theme] of Object.entries(config.themes)) {
  const dark = mode === 'dark';
  const c = { ...theme, dark, accent: theme.squares[dark ? 4 : 3] };
  const rows = layout(c);
  for (const row of rows) {
    const [width] = sizes[row.length];
    for (const { id, height, body, alt } of row) {
      const file = `${id}-${mode}.svg`;
      await writeFile(new URL(file, cards), await svg(c, width, height, body, alt));
      generated.add(file);
    }
  }
  if (!dark) {
    const readme = rows.map(row =>
      `<p align="center">\n${row.map(card => picture(card, sizes[row.length][1])).join('\n')}\n</p>`
    ).join('\n\n');
    await writeFile(new URL('../README.md', import.meta.url), readme + '\n');
  }
  console.log(`Rendered ${rows.flat().length} ${mode} cards.`);
}

for (const file of await readdir(cards)) {
  if (/^(about|project-[1-4])(-[a-f0-9]{12})?-(dark|light)\.svg$/.test(file) && !generated.has(file)) {
    await unlink(new URL(file, cards));
  }
}
