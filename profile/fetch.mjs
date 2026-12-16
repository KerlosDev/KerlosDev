import { mkdir, writeFile } from 'node:fs/promises';
import config from './config.json' with { type: 'json' };

const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log('No GITHUB_TOKEN. Skipping GitHub fetch; render will use cached or labeled sample data.');
  process.exit(0);
}

async function query(document, variables) {
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ query: document, variables }),
    signal: AbortSignal.timeout(60000)
  });
  if (!response.ok) throw new Error(`GitHub GraphQL: HTTP ${response.status}`);
  const { data, errors } = await response.json();
  if (errors?.length) throw new Error(errors.map(e => e.message).join('\n'));
  return data;
}

const login = config.username;
const to = new Date();
const from = new Date(to);
from.setUTCDate(from.getUTCDate() - 364);
from.setUTCHours(0, 0, 0, 0);
const { user } = await query(`query Profile($login:String!, $from:DateTime!, $to:DateTime!) {
  user(login:$login) {
    followers { totalCount }
    contributionsCollection(from:$from, to:$to) {
      totalCommitContributions totalPullRequestContributions totalIssueContributions
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount contributionLevel } }
      }
    }
  }
}`, { login, from, to });

const collection = user.contributionsCollection;
const calendar = collection.contributionCalendar;
const data = {
  login,
  followers: user.followers.totalCount,
  commits: collection.totalCommitContributions,
  prs: collection.totalPullRequestContributions,
  issues: collection.totalIssueContributions,
  total: calendar.totalContributions,
  days: calendar.weeks.flatMap(w => w.contributionDays),
  repos: 0,
  stars: 0,
  languages: {}
};

const fields = `edges { size node { name } } pageInfo { hasNextPage endCursor }`;
let cursor = null;
do {
  const { user: { repositories } } = await query(`query Repos($login:String!, $cursor:String) {
    user(login:$login) {
      repositories(first:50, after:$cursor, ownerAffiliations:[OWNER], privacy:PUBLIC) {
        pageInfo { hasNextPage endCursor }
        nodes { id stargazerCount isFork languages(first:100) { ${fields} } }
      }
    }
  }`, { login, cursor });
  for (const repo of repositories.nodes) {
    data.repos++;
    data.stars += repo.stargazerCount;
    if (repo.isFork) continue;
    let page = repo.languages;
    while (page) {
      for (const { size, node } of page.edges) {
        data.languages[node.name] = (data.languages[node.name] ?? 0) + size;
      }
      if (!page.pageInfo.hasNextPage) break;
      const { node } = await query(`query Languages($id:ID!, $after:String!) {
        node(id:$id) { ... on Repository { languages(first:100, after:$after) { ${fields} } } }
      }`, { id: repo.id, after: page.pageInfo.endCursor });
      page = node.languages;
    }
  }
  cursor = repositories.pageInfo.hasNextPage ? repositories.pageInfo.endCursor : null;
} while (cursor);

await mkdir(new URL('data/', import.meta.url), { recursive: true });
await writeFile(new URL('data/github.json', import.meta.url), JSON.stringify(data, null, 2) + '\n');
console.log(`Fetched @${login}: ${data.days.length} days and ${data.repos} public repositories.`);
