// src/shell-blocks.mjs - render the shell-owned template files from the
// installed coreforge instead of carrying a second copy of them.
//
// `monoforge` owns the slots (FORGE-TODO, tokens, the profile chain), not the
// shell's docs rig or CI bytes. The renderer reads coreforge's public block
// seam so a stamped repo inherits the shell the factory actually installed.
// A factory that cannot load coreforge (a worker bundle) falls back to the
// template copies, and test/shell-blocks.test.cjs refuses those copies once
// they drift from a fresh render.
const DOCS_ROOT = 'templates/monoforge/docs/'
const CI_ROOT = 'templates/monoforge-headless/.github/workflows/'
const CI_RENAME = { 'docs-deploy.yml': 'docs.yml' }
const STALE = ['templates/monoforge/docs/assets/css/style.css']

export const SHELL_BLOCK_PATHS = [...STALE]

// The specifiers are built at runtime so a worker bundle (esbuild) leaves the
// import alone: this seam is Node-only, and a worker has no coreforge package.
const loadCoreforge = () =>
  Promise.all([
    import(['coreforge', 'blocks'].join('/')),
    import(['coreforge', 'lib', 'publish', 'render.cjs'].join('/')),
  ])

export async function renderShellBlocks({ load } = {}) {
  const [{ resolveBlock }, render] = load ? await load() : await loadCoreforge()
  const { renderPublishLane } = render.default ?? render
  const docs = await resolveBlock('docs-shell', { fillIdentity: false })
  const ci = await resolveBlock('ci', { fillIdentity: false })
  const out = new Map()
  for (const [rel, buf] of docs.files) {
    if (rel.startsWith('docs/')) out.set(DOCS_ROOT + rel.slice('docs/'.length), buf)
  }
  for (const [rel, buf] of ci.files) {
    if (!rel.startsWith('.github/workflows/')) continue
    const name = rel.slice('.github/workflows/'.length)
    out.set(CI_ROOT + (CI_RENAME[name] ?? name), buf)
  }
  out.set(CI_ROOT + 'publish.yml', Buffer.from(renderPublishLane({ flavor: 'adopter', publishers: ['npm'] }), 'utf8'))
  return out
}
