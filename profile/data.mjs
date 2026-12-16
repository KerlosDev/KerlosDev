import { readFile } from 'node:fs/promises';

const levels = ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE'];
export const level = day => levels.indexOf(day.contributionLevel);
export const number = n => n.toLocaleString('en-US');
export const date = (value, options = { month: 'short', year: 'numeric' }) =>
  new Date(value).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' });

function sample() {
  // A repeatable fixture, never written to the real data cache.
  let seed = 259;
  const days = Array.from({ length: 365 }, (_, i) => {
    seed = seed * 16807 % 2147483647;
    const active = (i >= 165 && i <= 185) || i >= 357 || (i !== 356 && seed % 10 > 3);
    const count = active ? 1 + seed % 8 : 0;
    return {
      date: new Date(Date.UTC(2025, 0, i+1)).toISOString().slice(0, 10),
      contributionCount: count, contributionLevel: levels[Math.ceil(count / 2)]
    };
  });
  return {
    sample: true, commits: 782, prs: 46, issues: 18, stars: 97, repos: 32,
    languages: { JavaScript: 38200, TypeScript: 23700, PHP: 18100, CSS: 9300, HTML: 6400, Other: 4300 },
    days, total: days.reduce((sum, d) => sum + d.contributionCount, 0)
  };
}

export async function loadData(login) {
  try {
    const data = JSON.parse(await readFile(new URL('data/github.json', import.meta.url), 'utf8'));
    if (data.login === login) return data;
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
  console.log('Using labeled sample data for stats, languages and streak.');
  return sample();
}

// Largest remainders keep the rounded legend and all 100 cells in agreement.
export function percentages(languages) {
  const entries = Object.entries(languages).filter(([, size]) => size > 0).sort((a, b) => b[1]-a[1]);
  const sum = entries.reduce((s, [, size]) => s+size, 0);
  if (!sum) return [];
  if (entries.length > 6) entries.push(['Other', entries.splice(5).reduce((s, [, size]) => s+size, 0)]);
  const parts = entries.map(([name, size]) => {
    const share = 100*size/sum;
    return { name, count: Math.floor(share), remainder: share % 1 };
  });
  const left = 100 - parts.reduce((s, p) => s+p.count, 0);
  parts.toSorted((a,b) => b.remainder-a.remainder).slice(0,left).forEach(p => p.count++);
  return parts.filter(p => p.count > 0);
}

export function streaks(days) {
  let current = [], longest = [];
  for (const [i, day] of days.entries()) {
    if (day.contributionCount > 0) {
      current.push(day);
      if (current.length > longest.length) longest = current;
    } else if (i !== days.length - 1) {
      // Today's empty square doesn't break a run until the day ends.
      current = [];
    }
  }
  return { current, longest };
}
