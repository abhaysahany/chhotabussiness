/**
 * Runs after `vite build`. Writes one HTML file per indexable page, each with its
 * own title, description and canonical, plus app.html: a noindex shell for every
 * other route (dashboard, member profiles, referral links, unknown URLs).
 */
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const ssrDir = path.join(root, 'node_modules', '.prerender');

const memoryStorage = () => ({ getItem: () => null, setItem() {}, removeItem() {} });
Object.defineProperty(globalThis, 'localStorage', { value: memoryStorage(), configurable: true });
Object.defineProperty(globalThis, 'sessionStorage', { value: memoryStorage(), configurable: true });

const escapeHtml = (text) =>
  text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function replaceOnce(html, pattern, replacement) {
  const count = (html.match(new RegExp(pattern.source, `${pattern.flags}g`)) || []).length;
  if (count !== 1) throw new Error(`Expected one match for ${pattern} in index.html, found ${count}`);
  return html.replace(pattern, () => replacement);
}

const metaPattern = (attr, key) => new RegExp(`<meta\\s+${attr}="${key}"\\s+content="[^"]*"\\s*/?>`);
const setMeta = (html, attr, key, content) =>
  replaceOnce(html, metaPattern(attr, key), `<meta ${attr}="${key}" content="${escapeHtml(content)}" />`);

function setTitle(html, title) {
  let out = replaceOnce(html, /<title>[^<]*<\/title>/, `<title>${escapeHtml(title)}</title>`);
  out = setMeta(out, 'property', 'og:title', title);
  return setMeta(out, 'name', 'twitter:title', title);
}

function pageHtml(template, page, url, body) {
  let html = setTitle(template, page.title);
  html = setMeta(html, 'name', 'description', page.description);
  html = setMeta(html, 'property', 'og:description', page.description);
  html = setMeta(html, 'name', 'twitter:description', page.description);
  html = setMeta(html, 'property', 'og:url', url);
  html = replaceOnce(html, /<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${url}" />`);
  if (!body) return html;

  // Drop the static content when this file is served for another route or to a signed-in member.
  const guard = `<script>if((location.pathname.replace(/\\/+$/,'')||'/')!=='${page.path}'||localStorage.getItem('user_token'))document.getElementById('root').textContent=''</script>`;
  return replaceOnce(html, /<div id="root"><\/div>/, `<div id="root">${body}</div>\n    ${guard}`);
}

function shellHtml(template, title) {
  let html = setTitle(template, title);
  html = setMeta(html, 'name', 'robots', 'noindex, follow');
  html = replaceOnce(html, /\s*<link rel="canonical" href="[^"]*"\s*\/?>/, '');
  return replaceOnce(html, new RegExp(`\\s*${metaPattern('property', 'og:url').source}`), '');
}

await build({
  root,
  logLevel: 'warn',
  build: { ssr: 'src/entry-prerender.jsx', outDir: ssrDir, emptyOutDir: true, copyPublicDir: false },
});

const app = await import(pathToFileURL(path.join(ssrDir, 'entry-prerender.js')).href);
const template = await readFile(path.join(dist, 'index.html'), 'utf8');

const outputs = [['app.html', shellHtml(template, app.DEFAULT_TITLE)]];
for (const page of app.INDEXABLE_PAGES) {
  const body = page.prerenderBody ? await app.renderRoute(page.path) : '';
  if (page.prerenderBody && !body.includes('<h1')) {
    throw new Error(`Prerendered ${page.path} has no <h1>; the page did not render`);
  }
  outputs.push([page.file, pageHtml(template, page, app.getCanonicalUrl(page), body)]);
}

for (const [file, html] of outputs) {
  for (const [asset] of html.matchAll(/\/assets\/[\w.-]+/g)) {
    if (!existsSync(path.join(dist, asset))) throw new Error(`${file} links to missing ${asset}`);
  }
  await writeFile(path.join(dist, file), html);
  console.log(`prerendered ${file} (${(html.length / 1024).toFixed(1)} kB)`);
}
process.exit(0);
