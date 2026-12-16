import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import config from './config.json' with { type: 'json' };
import { escape } from './svg.mjs';

const port = Number(process.env.PORT || 4389);
const root = new URL('../', import.meta.url);
const sun = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>';
const moon = '<path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/>';
const tab = (name, icon, active) => `<a href="/?theme=${name.toLowerCase()}" ${active ? 'aria-current="page"' : ''}>
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">${icon}</svg>${name}</a>`;

async function page(dark) {
  const readme = await readFile(new URL('README.md', root), 'utf8');
  const handle = escape(config.username);
  return `<!doctype html>
<html lang="en" data-mode="${dark ? 'dark' : 'light'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${handle} / README.md</title>
<link rel="icon" href="data:,">
<style>
  :root{color-scheme:light;--bg:#fff;--ink:#24292f;--muted:#656d76;--border:#d8dee4;--tab:#f6f8fa}
  [data-mode=dark]{color-scheme:dark;--bg:#0d1117;--ink:#f0f6fc;--muted:#9198a1;--border:#30363d;--tab:#161b22}
  body{background:var(--bg);color:var(--ink);margin:0 auto;padding:0 16px 32px;max-width:846px;font:16px/1.5 system-ui,sans-serif}
  header,h1,nav,nav a{display:flex;align-items:center}
  header{justify-content:space-between;margin:24px 0}
  h1{gap:10px;margin:0;font:600 15px/24px ui-monospace,Consolas,monospace}
  span{font-weight:400;color:var(--muted)}
  nav{padding:3px;border:1px solid var(--border);border-radius:10px;background:var(--tab)}
  nav a{gap:7px;color:var(--muted);text-decoration:none;padding:6px 12px;border-radius:7px;font-size:13px;font-weight:600}
  nav a[aria-current]{background:var(--bg);color:var(--ink);box-shadow:0 1px 4px #0002}
  a:focus-visible{outline:2px solid #ff5a5e}
  p{margin:0 0 16px;line-height:0}
  img{max-width:100%;vertical-align:middle}
  @media(max-width:480px){header{margin:16px 0}h1{font-size:13px;gap:6px}nav a{padding:5px 8px;font-size:12px}nav svg{display:none}p{margin-bottom:10px}}
</style>
</head>
<body>
<header><h1><svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
  <path fill="#ff5a5e" d="M0 0h6v6H0zM0 8h6v6H0zM0 16h6v6H0zM8 8h6v6H8zM16 0h6v6h-6zM16 16h6v6h-6z"/>
</svg>${handle}<span>/</span>README.md</h1>
<nav aria-label="Preview theme">${tab('Light', sun, !dark)}${tab('Dark', moon, dark)}</nav></header>
<main>${readme.replaceAll('(prefers-color-scheme: dark)', dark ? '(min-width: 0px)' : '(max-width: 0px)')}</main>
</body></html>`;
}

createServer(async (request, response) => {
  const url = new URL(request.url, 'http://localhost');
  response.setHeader('Cache-Control', 'no-store');
  try {
    if (url.pathname === '/') {
      response.setHeader('Content-Type', 'text/html; charset=utf-8');
      response.end(await page(url.searchParams.get('theme') !== 'light'));
    } else if (/^\/profile\/cards\/[\w-]+\.svg$/.test(url.pathname)) {
      response.setHeader('Content-Type', 'image/svg+xml');
      response.end(await readFile(new URL(url.pathname.slice(1), root)));
    } else {
      response.writeHead(404).end();
    }
  } catch (err) {
    console.error(err);
    response.writeHead(500).end();
  }
}).listen(port, '127.0.0.1', () => console.log(`Preview: http://127.0.0.1:${port}/`));
