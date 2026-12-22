/**
 * site.config.js - THE site identity, authored once, read everywhere.
 *
 * This is the one file an adopter edits for identity. Everything else derives
 * from it: the JS surfaces import it directly (no generation, no drift), and
 * `npm run sync` fans the non-JS surfaces out of it (web/ssr.config.js,
 * docs/freestruct.config.yml, docs/_config.yml, web/public/robots.txt,
 * web/public/site.webmanifest). The brand census gate refuses an identity
 * literal that lives anywhere else, so "replace every YOUR... value" is
 * mechanical, not a manual hunt across three languages.
 *
 * Named site.config.js, not tresridge.config.js, on purpose: the config is
 * named for the CONCERN (the site), never the tool. prestruct reads
 * web/ssr.config.js and freestruct discovers docs/freestruct.config.yml - both
 * engine-owned, both DERIVED here. A product-named config would force those
 * engines to depend on this repo; this shape keeps the dependency pointing
 * from shell to engines, never the reverse (the derivation model, PRD 5.1).
 *
 * The docs identity (docs/_config.yml, freestruct.config.yml) and the landing
 * identity (ssr.config.js, robots, webmanifest) come from ONE block below, so
 * the landing and the docs cannot disagree about who they are.
 */
export default {
  // --- identity -----------------------------------------------------------
  name: 'tresridge',
  wordmark: { accent: 'tres', rest: 'ridge' },
  badge: 'v1.3.0',
  tagline: 'Declare the edge, resolve or refuse.',
  description:
    'The .tres relation standard: point tresridge at the tree you already have, and it tells you what you have, what dangles, and what is undeclared.',
  url: 'https://tresridge.creadev.org',
  docsOnly: false,
  // Which registries this tree publishes to: npm is the default, and the
  // publish lane is rendered from the set.
  // refuseZero: the 0.x publish refusal, opt-in. Off, because most projects
  // start at 0.x and the refusal was a family policy, not a safety property.
  release: { publishers: ['npm'], refuseZero: false, tagTrigger: true },
  repo: 'https://github.com/dhaupin/tresridge',
  // The registry page. npm has no generated surface here, but the header nav and
  // the docs both link it, so it lives where identity lives - the brand census
  // refuses this URL typed anywhere else.
  npm: 'https://www.npmjs.com/package/tresridge',
  author: 'dhaupin',
  license: 'MIT',
  keywords:
    'tresridge, tres, godot, relations, graph, spec, lint, dangling-reference, docs, landing-page, prerender, react, vite',

  // AI-crawler policy: prestruct writes dist/robots.txt from this block.
  robots: { aeo: { aiBots: 'allow' } },

  // The maker line + org (footer + the docs layout's provenance row).
  maker: { label: 'Creadev.org', url: 'https://creadev.org' },
  org: { name: 'Creadev.org', url: 'https://creadev.org' },

  // The site's profile and mount point. `static` drops the client bundle and
  // prerenders only; this tree ships the React landing + docs, so it is a
  // `landing` site (the routes below carry every route the profile requires).
  // `site` was never a profile - coreforge's registry is landing, content,
  // docs, static - and 1.9.0 runs profile:check in every battery, so it fails
  // the first `coreforge check` after the upgrade (tresridge#85).
  profile: 'landing',
  mount: {
    path: '/',
    mode: 'root',
  },

  // --- docs ---------------------------------------------------------------
  // docsUrl is the full public docs URL; docsHost is the Jekyll `url` (the
  // freestruct layer reads host + path separately).
  docs: {
    enabled: true,
    title: 'tresridge docs',
    url: 'https://docs.creadev.org/tresridge',
    host: 'https://docs.creadev.org',
    baseurl: '/tresridge',
  },

  // --- theme --------------------------------------------------------------
  // The two axes as data. themeKey/schemeKey are protocol constants shared by
  // the pre-paint bootstrap, both switches, and the docs layout - they are NOT
  // brand, so they stay stable across rebrands.
  layout: {
    kit: 'default',
  },

  theme: {
    pack: 'default',
    themeKey: 'site-theme',
    schemeKey: 'site-paint-scheme',
    defaultMode: 'light',
    defaultScheme: 'petrol',
  },

  // --- build lifecycle (the site's engine runs inside tresridge) ----------
  // 'shell' is the landing rig this file stamps and `update` keeps; 'external'
  // is an app that brings its own entry, routes and index.html.
  web: {
    mode: 'shell',
  },

  build: {
    prebuild: [],
    check: [],
    verify: [],
    // after the build, before the head/shipped audits
    postbuild: [],
  },

  // --- performance budget (gzip KB) ----------------------------------------
  performance: {
    jsKb: 200,
    cssKb: 30,
  },

  // --- nav vocabulary -----------------------------------------------------
  // ONE list the header, the burger sidebar, and the footer all render from.
  // 'site' = internal route (NavLink-active); 'out' = external surface (the
  // header GitHub icon replaces this entry's label there; the footer still
  // renders the text link).
  nav: [
    { label: 'Home', to: '/', end: true, group: 'site' },
    { label: 'Start', to: '/start', group: 'site' },
    { label: 'Why', to: '/why', group: 'site' },
    { label: 'What', to: '/what', group: 'site' },
    { label: 'How', to: '/how', group: 'site' },
    { label: 'Packs', to: '/packs', group: 'site' },
    { label: 'About', to: '/about', group: 'site' },
    { label: 'Status', to: '/status', group: 'site' },
    { label: 'Docs', href: 'https://docs.creadev.org/tresridge/', group: 'out' },
    { label: 'GitHub', href: 'https://github.com/dhaupin/tresridge', group: 'out' },
    { label: 'npm', href: 'https://www.npmjs.com/package/tresridge', group: 'out' },
  ],
  // Footer-only extras (legal + provenance). Keep legal labels smaller than
  // the nav; provenance links belong in the footer, not the header.
  footerExtras: [
    { label: 'Terms', href: '/terms' },
    { label: 'Privacy', href: '/privacy' },
  ],

  apps: [
    { id: "vant", name: "Vant", url: "https://vant.creadev.org", blurb: "The agent OS that remembers its own work: a git-backed brain served over MCP, governed like any member." },
    { id: "coreforge", name: "Coreforge", url: "https://coreforge.creadev.org", blurb: "The site rig: one config file, four verbs, two surfaces, zero hand-editing of brand data." },
    { id: "monoforge", name: "Monoforge", url: "https://monoforge.creadev.org", blurb: "The stamp: new, cut, doctor, and lock, so a repo is born from proven blocks with its truth slots filled." },
    { id: "crashtest", name: "Crashtest", url: "https://crashtest.creadev.org", blurb: "Adversarial in-process QA: seeded campaigns whose verdicts refuse new exploits by name." },
    { id: "eyestruct", name: "Eyestruct", url: "https://eyestruct.creadev.org", blurb: "Deterministic look and diff over the rendered surface, with committed visual memory in labs/.eyes/." },
    { id: "poststruct", name: "Poststruct", url: "https://poststruct.creadev.org", blurb: "Audit of what shipped: baked HTML, links, i18n, feeds, and the family voice module." },
    { id: "govstruct", name: "Govstruct", url: "https://govstruct.creadev.org", blurb: "The controller layer: one manifest of members, one render surface per shape, one doctor that verifies suite truth." },
    { id: "memstruct", name: "Memstruct", url: "https://memstruct.creadev.org", blurb: "The memory interchange: one record format and one merge contract, so any two memory systems exchange memory without a rewrite." },
    { id: "gamestruct", name: "Gamestruct", url: "https://gamestruct.creadev.org", blurb: "One semantic tree, two lanes: the same named, role-tagged nodes serve a human on a screen reader and a machine agent, with one event stream." },
    { id: "prestruct", name: "Prestruct", url: "https://prestruct.creadev.org", blurb: "Build-time prerendering and structured-data injection: one HTML page per route, one sitemap." },
    { id: "freestruct", name: "Freestruct", url: "https://freestruct.creadev.org", blurb: "The after-build SEO layer: runs and injects over the baked output, basePath aware." },
    { id: "gistory", name: "Gistory", url: "https://gistory.creadev.org", blurb: "The prompt keeper and the prototype factory: staging trees plus the ferry that lands proven blocks." },
    { id: "stegoframe", name: "Stegoframe", url: "https://stegoframe.creadev.org", blurb: "A steganography frame for carrying payloads inside images." },
    { id: "audithole", name: "Audithole", url: "https://audithole.creadev.org", blurb: "A hole to drop an audit through: inspect what a build shipped." },
    { id: "migrare", name: "Migrare", url: "https://migrare.creadev.org", blurb: "A migration tool, parked: the work is on hold and the rebrand is deferred, so it stays a status, not a removal." },
    { id: "packstruct", name: "Packstruct", url: "https://packstruct.creadev.org", blurb: "The shared /packs spec and its zero-dependency lint CLI; one manifest, entry, and lifecycle contract." },
    { id: "creadev", name: "Creadev.org", url: "https://creadev.org", blurb: "The shop and the home site: the reference deployment every other member is proven against." },
    { id: "synmergia", name: "Synmergia", url: "https://synmergia.com", blurb: "The reference deployment: 55 families, 344 edges; the runtime loader, the authoring baseline and the public Codex all read the declaration." },
    { id: "tresridge", name: "Tresridge", url: "https://tresridge.creadev.org", blurb: "The .tres relation standard: one edge grammar, one resolution contract, many hosts. Speaks packstruct v1 as both host and producer." },
    { id: "railyard", name: "Railyard", url: "https://railyard.creadev.org", blurb: "The composer and the real factory: declares the suite, holds the mount registry, dispatches work across it." },
  ],

  // --- routes -------------------------------------------------------------
  // One entry per Route in web/src/AppLayout.jsx; drives the sitemap, the
  // prerender list, and the per-page meta. `title`/`description` are the
  // canonical per-route meta; the page component may override via usePageMeta.
  routes: [
    {
      path: '/',
      priority: '1.0',
      changefreq: 'monthly',
      meta: {
        title: 'tresridge - the .tres relation standard',
        description:
          'Point tresridge at the tree you already have: it tells you what you have, what dangles, and what is undeclared, before you write a single declaration.',
      },
    },
    {
      path: '/start',
      priority: '0.8',
      changefreq: 'monthly',
      meta: {
        title: 'Start | tresridge',
        description:
          'Adopt tresridge in three commands: derive the graph, resolve what needs a human call, then gate on one lint. Plus the exit contract and the reader seam.',
      },
    },
    {
      path: '/why',
      priority: '0.7',
      changefreq: 'monthly',
      meta: {
        title: 'Why | tresridge',
        description:
          'A dangling reference is not an error in most trees. Why the refusal belongs at author time, why findings must fail, and what a baseline with a clock replaces.',
      },
    },
    {
      path: '/what',
      priority: '0.7',
      changefreq: 'monthly',
      meta: {
        title: 'What | tresridge',
        description:
          'A family is a directory, an id is a filename stem, an edge is a field: the five edge kinds, the declaration, and the three commands that gate a tree.',
      },
    },
    {
      path: '/how',
      priority: '0.8',
      changefreq: 'monthly',
      meta: {
        title: 'How tresridge checks a tree - five steps to a refusal',
        description:
          'Read the tree, take one declaration, resolve five kinds of edge, refuse by name, excuse only on the record. The exit codes a pipeline branches on.',
      },
    },
    {
      path: '/packs',
      priority: '0.6',
      changefreq: 'monthly',
      meta: {
        title: 'Packs | tresridge',
        description:
          'Extend the lint without forking it: host rules through --rules, packs through packstruct v1, and lint-packs to prove a pack cannot invent a code or weaken a refusal.',
      },
    },
    {
      path: '/about',
      priority: '0.5',
      changefreq: 'yearly',
      meta: {
        title: 'About | tresridge',
        description:
          'A spec and its handler, not a service: the law tresridge holds, how the grammar and the package version independently, and the MIT terms.',
      },
    },
    {
      path: '/status',
      priority: '0.6',
      changefreq: 'weekly',
      meta: {
        title: 'Family status | tresridge',
        description:
          'The family-status@1 dialect: every struct-family member serves its verdicts at /status.json, generated on every web build, and reads the others with the same schema.',
      },
    },
    {
      path: '/terms',
      priority: '0.3',
      changefreq: 'yearly',
      meta: {
        title: 'Terms | tresridge',
        description: 'The terms of use for tresridge, the .tres relation standard: what it promises, what it does not, and how it is licensed.',
      },
    },
    {
      path: '/privacy',
      priority: '0.3',
      changefreq: 'yearly',
      meta: {
        title: 'Privacy | tresridge',
        description: 'What this site collects: nothing hidden, no tracking, no telemetry. tresridge is a lint you run, not a service you sign up for.',
      },
    },
  ],

  // The static 404 the host serves every miss; the shape + copy match
  // pages/NotFound.jsx so the host-not-found and the hydrate-not-found read
  // as one page, not two.
  notFound: {
    heading: '404',
    body: 'That page does not exist here.',
    primaryCta: { label: 'Back home', href: '/' },
  },
}
