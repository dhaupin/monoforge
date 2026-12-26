/**
 * site.config.js - THE site identity, authored once, read everywhere.
 *
 * This is the one file an adopter edits for identity. Everything else derives
 * from it: the JS surfaces import it directly (no generation, no drift), and
 * `npm run sync` fans the non-JS surfaces out of it (web/ssr.config.js,
 * docs/freestruct.config.yml, docs/_config.yml,
 * web/public/site.webmanifest). The brand census gate refuses an identity
 * literal that lives anywhere else, so "replace every YOUR... value" is
 * mechanical, not a manual hunt across three languages.
 *
 * Named site.config.js, not monoforge.config.js, on purpose: the config is
 * named for the CONCERN (the site), never the tool. prestruct reads
 * web/ssr.config.js and freestruct discovers docs/freestruct.config.yml - both
 * engine-owned, both DERIVED here. A product-named config would force those
 * engines to depend on this repo; this shape keeps the dependency pointing
 * from shell to engines, never the reverse (the derivation model, PRD 5.1).
 *
 * The docs identity (docs/_config.yml, freestruct.config.yml) and the landing
 * identity (ssr.config.js, webmanifest) come from ONE block below, so
 * the landing and the docs cannot disagree about who they are.
 */
const npmUrl = 'https://www.npmjs.com/package/monoforge'

export default {
  // --- identity -----------------------------------------------------------
  name: 'monoforge',
  wordmark: { accent: 'mono', rest: 'forge' },
  badge: 'v1.2.0',
  tagline: 'The struct-family factory: stamp fleet repos from proven template blocks, doctor them for truth, lock them verifiably.',
  description:
    'The fleet factory - stamp a repo from proven template blocks, doctor it for truth, lock it verifiably.',
  url: 'https://monoforge.creadev.org',
  docsOnly: false,
  repo: 'https://github.com/dhaupin/monoforge',
  npm: npmUrl,
  release: { publishers: ['npm'], tagTrigger: true, refuseZero: true },
  author: 'dhaupin',
  license: 'MIT',
  keywords:
    'monoforge, factory, scaffold, generator, ci, stamp, doctor, lock, struct-family, creadev, prerender, prestruct',

  // AI-crawler policy: prestruct writes dist/robots.txt from this block.
  robots: { aeo: { aiBots: 'allow' } },

  // The maker line + org (footer + the docs layout's provenance row).
  maker: { label: 'Creadev.org', url: 'https://github.com/dhaupin' },
  org: { name: 'Creadev.org', url: 'https://github.com/dhaupin' },

  // --- docs ---------------------------------------------------------------
  // docsUrl is the full public docs URL; docsHost is the Jekyll `url` (the
  // freestruct layer reads host + path separately).
  profile: '',

  mount: {
    path: '/',
    mode: 'root',
  },

  docs: {
    enabled: true,
    title: 'monoforge docs',
    url: 'https://docs.creadev.org/monoforge',
    host: 'https://docs.creadev.org',
    baseurl: '/monoforge',
  },

  // --- theme --------------------------------------------------------------
  // The two axes as data. themeKey/schemeKey are protocol constants shared by
  // the pre-paint bootstrap, both switches, and the docs layout - they are NOT
  // brand, so they stay stable across rebrands.
  layout: {
    kit: '',
  },

  theme: {
    pack: '',
    themeKey: 'site-theme',
    schemeKey: 'site-paint-scheme',
    defaultMode: 'light',
    defaultScheme: 'petrol',
  },

  // --- build lifecycle (the site's engine runs inside monoforge) ----------
  build: {
    prebuild: [],
    check: [],
    verify: [],
  },

  web: {
    mode: 'shell',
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
    { label: 'Packs', to: '/packs', group: 'site' },
    ...(npmUrl ? [{ label: 'npm', href: npmUrl, group: 'out' }] : []),
    { label: 'GitHub', href: 'https://github.com/dhaupin/monoforge', group: 'out' },
  ],
  // Footer-only extras (legal + provenance). Keep legal labels smaller than
  // the nav; provenance links belong in the footer, not the header.
  footerExtras: [
    { label: 'Terms', href: '/terms' },
    { label: 'Privacy', href: '/privacy' },
  ],

  // --- suite launcher -----------------------------------------------------
  // One list feeds both headers; the launcher sits LEFT of the burger.
  // A site with no suite ships an empty list and renders nothing.
  apps: [],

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
        title: 'monoforge',
        description:
          'The fleet factory - stamp a repo from proven template blocks, doctor it for truth, lock it verifiably.',
      },
    },
    {
      path: '/why',
      priority: '0.7',
      changefreq: 'monthly',
      meta: {
        title: 'Why | monoforge',
        description:
          'Generated green is never shipped. Why a factory repo must refuse unfilled slots instead of warning, and why stamped blocks come only from instances already proven.',
      },
    },
    {
      path: '/what',
      priority: '0.7',
      changefreq: 'monthly',
      meta: {
        title: 'What | monoforge',
        description:
          'One zero-dependency factory: stamp a repo from proven blocks, doctor it against the truth battery, cut a component family, and lock the green tree with a checksum.',
      },
    },
    {
      path: '/about',
      priority: '0.5',
      changefreq: 'yearly',
      meta: {
        title: 'About | monoforge',
        description:
          'Who builds monoforge, the struct family it stamps for, and the MIT license and provenance terms.',
      },
    },
    {
      path: '/packs',
      priority: '0.6',
      changefreq: 'monthly',
      meta: {
        title: 'Packs | monoforge',
        description:
          'monoforge carries no packs of its own yet, deliberately: a pack lands when a failure class does. This page states the family pack contract and where packs run today.',
      },
    },
    {
      path: '/status',
      priority: '0.6',
      changefreq: 'weekly',
      meta: {
        title: 'Family status | monoforge',
        description:
          'The family-status@1 dialect: every struct-family member serves its verdicts at /status.json, generated on every web build, and reads the others with the same schema.',
      },
    },
    {
      path: '/terms',
      priority: '0.3',
      changefreq: 'yearly',
      meta: {
        title: 'Terms | monoforge',
        description: 'Terms of use for the monoforge shell and this site: what you may build with it, and the warranty it does not carry.',
      },
    },
    {
      path: '/privacy',
      priority: '0.3',
      changefreq: 'yearly',
      meta: {
        title: 'Privacy | monoforge',
        description: 'What this site collects: nothing hidden, no tracking states to find, and no third-party script reading your page.',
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
