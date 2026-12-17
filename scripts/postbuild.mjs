/**
 * Runs after `vite build`. Zero dependencies.
 *
 * 1. Writes one static HTML entry per route (dist/<route>/index.html) with that route's own
 *    <title>, description, canonical URL and Open Graph tags, so crawlers and link previews
 *    see correct metadata and clean URLs work on any static host. The page content itself is
 *    still rendered in the browser; this is not full server-side rendering.
 * 2. Writes dist/404.html (SPA fallback for GitHub Pages and similar hosts).
 * 3. Writes dist/sitemap.xml and dist/robots.txt using SITE_URL.
 *
 * Environment:
 *   SITE_URL   Public origin plus base path, e.g. https://going-up-max.github.io/DataAtlas
 *              (default shown below). No trailing slash.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const SITE = (process.env.SITE_URL || 'https://going-up-max.github.io/DataAtlas').replace(/\/+$/, '');

if (!existsSync(join(dist, 'index.html'))) {
  console.error('postbuild: dist/index.html not found. Run "vite build" first.');
  process.exit(1);
}

const template = readFileSync(join(dist, 'index.html'), 'utf8');
const routes = JSON.parse(readFileSync(join(root, 'src/router/routes.meta.json'), 'utf8'));
const discoveries = JSON.parse(readFileSync(join(root, 'src/data/discoveries/discoveries.json'), 'utf8')).discoveries;

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function render({ path, title, description, indexable }) {
  const url = SITE + (path === '/' ? '/' : path);
  let html = template;
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`);
  html = html.replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(description)}$2`);
  html = html.replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${esc(title)}$2`);
  html = html.replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${esc(description)}$2`);
  html = html.replace(/<link rel="canonical" href="[^"]*" id="canonical-link" \/>/, `<link rel="canonical" href="${url}" id="canonical-link" />`);
  const extra = `    <meta property="og:url" content="${url}" />\n    <meta name="robots" content="${indexable ? 'index,follow' : 'noindex,follow'}" />\n`;
  html = html.replace('</head>', `${extra}  </head>`);
  return html;
}

function write(relPath, content) {
  const file = join(dist, relPath);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}

const pages = [
  ...routes,
  ...discoveries.map((d) => ({
    path: `/discovery/${d.id}`,
    title: `${d.headline} | DataAtlas`,
    description: d.summary,
    indexable: true,
  })),
];

for (const p of pages) {
  const html = render(p);
  if (p.path === '/') write('index.html', html);
  else write(join(p.path, 'index.html'), html);
}
write('404.html', render({ path: '/404', title: 'Page not found | DataAtlas', description: 'This page does not exist.', indexable: false }));

const today = new Date().toISOString().slice(0, 10);
const urls = pages.filter((p) => p.indexable);
write(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((p) => `  <url><loc>${SITE}${p.path === '/' ? '/' : p.path}</loc><lastmod>${today}</lastmod></url>`)
    .join('\n')}\n</urlset>\n`,
);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);

console.log(`postbuild: wrote ${pages.length} route pages, 404.html, sitemap.xml (${urls.length} URLs) for ${SITE}`);
