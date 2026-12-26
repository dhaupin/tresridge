// The site content battery: the shared prose, the projection into the docs
// lane, and the renderer both surfaces depend on.
//
// These are the claims that no other gate judges: `sync:check` compares the
// projection but not whether the renderer can render what it projects, and the
// build refuses a Liquid placeholder but not a table that fell back to pipes.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { renderMarkdown, parseFrontmatter } from '../web/src/components/markdown.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
let checks = 0;
const fail = [];

const check = (name, ok, detail = '') => {
  checks++;
  if (!ok) fail.push(`${name}${detail ? ` - ${detail}` : ''}`);
};

const PAGES = ['why', 'what', 'how'];

// -- the shared files are the only copy, and the docs lane is their projection
for (const page of PAGES) {
  const shared = read(`web/src/shared/${page}.md`);
  const docs = read(`docs/${page}.md`);
  const { data: meta, body } = parseFrontmatter(shared);
  check(`${page}: the shared file has a title`, !!meta.title, page);
  check(`${page}: the shared file has a description`, !!meta.description, page);
  check(`${page}: docs names the shared file as its source`, docs.includes(`from web/src/shared/${page}.md`), page);
  check(`${page}: the docs body is the shared body`, docs.includes(body.trim()), `docs/${page}.md`);
  check(`${page}: the docs title is the shared title`, docs.includes(`title: ${meta.title}`), `docs/${page}.md`);
}

// -- no Liquid survives the projection: the landing cannot render it, and the
// shipped gate only catches the ones that reach a baked page.
for (const page of PAGES) {
  const shared = read(`web/src/shared/${page}.md`);
  check(`${page}: no Liquid in shared prose`, !/\{\{|\{%/.test(shared), page);
}

// -- the renderer carries the subset the prose uses
const tableSource = read('web/src/shared/what.md');
const tableHtml = renderMarkdown(tableSource);
check('a table in shared prose renders as a table', tableHtml.includes('<table>'), 'web/src/shared/what.md');
check('no separator row survives as text', !/\|\s*---/.test(tableHtml), 'web/src/shared/what.md');

const howHtml = renderMarkdown(read('web/src/shared/how.md'));
check('the how page renders its tables', (howHtml.match(/<table>/g) || []).length >= 2, 'web/src/shared/how.md');

const nested = renderMarkdown('| a | b |\n| --- | --- |\n| `x` | y |\n');
check('a cell renders inline code', nested.includes('<code>x</code>'), nested);
check('a table row is one row', (nested.match(/<tr>/g) || []).length === 2, nested);

// -- every route in the config has a page component, and every page is routed
const config = read('site.config.js');
const routes = read('web/src/pages/routes.jsx');
const paths = [...config.matchAll(/path:\s*'(\/[a-z-]*)'/g)].map((m) => m[1]);
const routed = new Set([...routes.matchAll(/path:\s*'([^']+)'/g)].map((m) => m[1]));
for (const path of paths) check(`route ${path} has a page component`, routed.has(path), 'web/src/pages/routes.jsx');
// The other direction was the silent one: a page the router renders and the
// config never lists ships with no prerendered HTML, no sitemap row and no
// description, and the check above still passes because it only reads config -> router.
const unrouted = [...routed].filter((p) => !paths.includes(p));
check('every page the router renders is a route the config lists', unrouted.length === 0, `absent from site.config.js routes: ${unrouted.join(', ')}`);
const routesBlock = config.slice(config.indexOf('\n  routes: ['), config.indexOf('\n  notFound:'));
for (const path of paths) {
  const at = routesBlock.indexOf(`path: '${path}'`);
  const block = routesBlock.slice(at, routesBlock.indexOf('},', at));
  check(`route ${path} carries a title and a description`, /title: '[^']+'/.test(block) && /description:\s*\n?\s*'[^']+'/.test(block), block.trim().split('\n').slice(0, 2).join(' '));
}
const pages = readdirSync(join(ROOT, 'web/src/pages')).filter((f) => f.endsWith('.jsx') && !['layout.jsx', 'shell.jsx', 'routes.jsx'].includes(f));
for (const file of pages) {
  const name = file.replace('.jsx', '');
  const path = name === 'Home' ? '/' : `/${name.toLowerCase()}`;
  const known = path === '/notfound' || paths.includes(path);
  check(`${file} is reachable from the route table`, known, path);
}

// -- every shared page is in the docs nav, or it is an orphan in the docs lane
const docsNav = read('docs/_data/nav.yml');
for (const page of PAGES) check(`${page} is listed in the docs nav`, docsNav.includes(`/tresridge/${page}/`) || docsNav.includes(`url: /${page}/`), 'docs/_data/nav.yml');

// -- every asset a stylesheet loads by absolute path is a file the build copies
// coreforge 1.10.4 declares `@font-face` at /fonts/inter-var-latin.woff2, but
// web/public/ is site-owned, so `update` puts the face in docs/assets/fonts and
// never in the landing's tree. The landing asked for a 404 and every browser
// fell back silently; nothing compared the url in the sheet to the file.
for (const sheet of ['web/src/styles.css', 'web/src/content.css', 'web/src/themes/active.css', 'web/src/pages.css'].filter((f) => existsSync(join(ROOT, f)))) {
  const css = read(sheet);
  for (const m of css.matchAll(/url\(\s*["']?(\/[^"')]+)["']?\s*\)/g)) {
    check(`${sheet} loads ${m[1]} from web/public`, existsSync(join(ROOT, 'web/public', m[1])), 'the file the build copies is missing');
  }
}

// -- every internal link lands on a page this site publishes
// A root-relative link is the site's own: if no page carries that permalink the
// reader gets a 404, and neither the Jekyll build nor any gate noticed. An
// anchor is the same claim about a heading, on this page or on another -
// `recipes.md` and `start.md` both link to `/tresridge/cli/#the-reader-seam`.
{
  const base = /^baseurl:\s*(\S+)/m.exec(read('docs/_config.yml'))?.[1];
  check('docs/_config.yml declares a baseurl', !!base, 'docs/_config.yml');
  const slug = (h) => h.trim().toLowerCase()
    .replace(/`([^`]*)`/g, '$1')
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/^-+|-+$/g, '');
  const permalink = (file, text) => {
    const declared = /^permalink:\s*(\S+)/m.exec(text)?.[1];
    const stem = declared ?? file.replace(/^docs\//, '').replace(/\.md$/, '');
    return `/${stem.replace(/^\/+|\/+$/g, '')}/`;
  };
  const docsFiles = readdirSync(join(ROOT, 'docs')).filter((f) => f.endsWith('.md'));
  const docsPages = docsFiles.map((f) => ({ file: `docs/${f}`, text: read(`docs/${f}`) }));
  const headings = (text) => new Set([...text.matchAll(/^#{1,6}\s+(.*)$/gm)].map((m) => slug(m[1])));
  const pages = new Map(docsPages.map((d) => [permalink(d.file, d.text), d]));
  const broken = [];
  let seen = 0;
  let anchored = 0;
  for (const { file, text } of docsPages) {
    const own = permalink(file, text);
    for (const m of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      const href = m[1];
      if (/^https?:|^mailto:/.test(href)) continue;
      const [raw, anchor] = href.split('#');
      const path = raw.startsWith('{{') ? /'([^']+)'/.exec(raw)?.[1] : raw;
      if (path && !path.startsWith('/')) continue;
      seen++;
      const target = path ? (path.startsWith(base) ? (path.slice(base.length) || '/') : path) : own;
      const key = target.endsWith('/') ? target : `${target}/`;
      const page = pages.get(key);
      if (!page) { broken.push(`${file}: ${href} is not a page`); continue; }
      if (!anchor) continue;
      anchored++;
      if (!headings(page.text).has(anchor)) broken.push(`${file}: ${href} names no heading`);
    }
  }
  check('the docs carry internal links to judge', seen >= 10, `read ${seen}`);
  check('the docs carry at least one anchor link', anchored >= 1, `read ${anchored}`);
  check('every internal link lands on a page this site publishes', broken.length === 0, broken.join(', '));
}

// -- the bytes a markdown page has to be, before any rule about its words
// A BOM or a CRLF in a page is invisible in every editor: Jekyll reads the BOM
// as content and misses the frontmatter, so the page loses its layout and nav
// and prints `title:` as body text. Nothing here compared bytes at all.
const markdown = [
  ...readdirSync(join(ROOT, 'docs')).filter((f) => f.endsWith('.md')).map((f) => `docs/${f}`),
  ...PAGES.map((page) => `web/src/shared/${page}.md`),
  'spec/SPEC.md'
];
check('the byte walk found the pages', markdown.length >= 10, `read ${markdown.length}`);
for (const rel of markdown) {
  const bytes = readFileSync(join(ROOT, rel));
  check(`${rel}: no byte-order mark`, !(bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf), rel);
  check(`${rel}: no CRLF`, !bytes.toString('latin1').includes('\r\n'), rel);
  check(`${rel}: valid UTF-8`, Buffer.from(bytes.toString('utf8'), 'utf8').equals(bytes), rel);
}

// -- a page that publishes has something on it
// `docs/spec.md` emptied to zero bytes passed every gate: sync:check only
// manages the shared column, the link walk finds no broken link in a page with
// no links, and the build renders an empty page without complaint. The nav
// gates prove a page exists, never that it says anything.
for (const rel of markdown) {
  if (!rel.startsWith('docs/')) continue;
  const { data: meta, body } = parseFrontmatter(read(rel));
  check(`${rel}: has a permalink`, !!meta.permalink, rel);
  check(`${rel}: has a description`, !!meta.description, rel);
  const headings = [...body.matchAll(/^# (.+)$/gm)].map((m) => m[1].trim());
  check(`${rel}: opens with one H1`, headings[0] === meta.title, `H1 ${JSON.stringify(headings[0])} vs title ${JSON.stringify(meta.title)}`);
  const words = body.split(/\s+/).filter(Boolean).length;
  check(`${rel}: carries a body`, words >= 100, `${words} word(s) after the frontmatter`);
}

// -- the tier CI runs is the tier a contributor runs
// `site:check` called `coreforge check` and CI calls `site:check`, so the 11
// opt-in gates ran in no lane at all - ACTION PINS among them, the gate that
// refuses a workflow action pinned to a moving tag.
const scripts = JSON.parse(read('package.json')).scripts
check('site:check runs the full gate tier', /coreforge check --all\b/.test(scripts['site:check']), scripts['site:check'])
check('CI runs the site gates through the script', /run: npm run site:check/.test(read('.github/workflows/test.yml')), '.github/workflows/test.yml')

if (fail.length) {
  console.error(`\n${fail.length} content check(s) failed of ${checks}:`);
  for (const f of fail) console.error(`  FAIL ${f}`);
  process.exit(1);
}
console.log(`content battery: ${checks} check(s) honest.`);
