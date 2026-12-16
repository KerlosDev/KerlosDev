import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import config from './config.json' with { type: 'json' };

const cwd = fileURLToPath(new URL('../', import.meta.url));
const env = { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' };
delete env.GITHUB_TOKEN;
const git = (...args) => execFileSync('git', args, { cwd, env, encoding: 'utf8' }).trim();
const publish = !process.argv.includes('--local');
const output = ['README.md', 'profile/cards'];

function checkBranch() {
  const repo = `https://github.com/${config.username}/${config.username}`.toLowerCase();
  const remote = git('remote', 'get-url', '--push', 'origin').toLowerCase().replace(/\.git$/, '');
  if (remote !== repo || git('branch', '--show-current') !== 'main') {
    throw new Error('Expected main in the configured GitHub profile repository.');
  }
  const [head] = git('ls-remote', '--exit-code', 'origin', 'refs/heads/main').split(/\s/);
  if (head !== git('rev-parse', 'HEAD')) throw new Error('Sync your main branch before refreshing.');
}

function githubToken() {
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN;
  // Ask Git's configured helper for this GitHub account. Only fetch.mjs receives the token.
  const input = `protocol=https\nhost=github.com\nusername=${config.gitAccount ?? config.username}\n\n`;
  const result = execFileSync('git', ['-c', 'credential.interactive=false', 'credential', 'fill'],
    { cwd, env, input, encoding: 'utf8' });
  const token = result.match(/^password=(.+)$/m)?.[1].trim();
  if (!token) throw new Error('Sign in with Git Credential Manager or set GITHUB_TOKEN.');
  return token;
}

function run(script, extra = {}) {
  execFileSync(process.execPath, [`profile/${script}.mjs`], {
    cwd, env: { ...env, ...extra }, stdio: 'inherit'
  });
}

if (publish) {
  checkBranch();
  if (git('status', '--porcelain')) throw new Error('Commit or stash local changes before refreshing.');
}
run('fetch', { GITHUB_TOKEN: githubToken() });
run('render');
run('check');

if (publish && git('status', '--porcelain', '--', ...output)) {
  checkBranch();
  git('add', '--', ...output);
  git('commit', '--only', '-m', 'Refresh GitHub profile cards', '--', ...output);
  git('push', 'origin', 'HEAD:refs/heads/main');
} else {
  console.log(publish ? 'Profile already up to date.' : 'Local preview updated.');
}
