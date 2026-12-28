// test/shell-blocks.test.cjs - the vendored shell bytes are a render, not a
// copy. The mapping half runs with an injected loader (the factory must stay
// testable on a coreforge that predates the block seam); the byte-for-byte
// drift half is skipped until the installed coreforge carries `blocks`.
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

const root = path.join(__dirname, '..')
const load = () => import(pathToFileURL(path.join(root, 'src/shell-blocks.mjs')).href)
const hasBlocks = () => import('coreforge/blocks').then(() => true, () => false)

test('the renderer maps docs-shell and ci into the template tree (injected loader)', async () => {
  const { renderShellBlocks } = await load()
  const docs = { files: new Map([['docs/_layouts/default.html', Buffer.from('layout')], ['docs/icon.svg', Buffer.from('icon')]]) }
  const ci = { files: new Map([['.github/workflows/docs-deploy.yml', Buffer.from('docs')], ['.github/workflows/test.yml', Buffer.from('test')]]) }
  const files = await renderShellBlocks({
    load: async () => [
      { resolveBlock: async (profile) => (profile === 'docs-shell' ? docs : ci) },
      { renderPublishLane: () => 'publish-lane' },
    ],
  })
  assert.deepEqual([...files.keys()].sort(), [
    'templates/monoforge-headless/.github/workflows/docs.yml',
    'templates/monoforge-headless/.github/workflows/publish.yml',
    'templates/monoforge-headless/.github/workflows/test.yml',
    'templates/monoforge/docs/_layouts/default.html',
    'templates/monoforge/docs/icon.svg',
  ])
  assert.equal(files.get('templates/monoforge-headless/.github/workflows/publish.yml').toString(), 'publish-lane')
})

test('every shell-owned template file is a fresh coreforge render', async (t) => {
  if (!(await hasBlocks())) return t.skip('installed coreforge has no blocks seam (>=1.11.0)')
  const { renderShellBlocks } = await load()
  const files = await renderShellBlocks()
  assert.ok(files.size >= 10, 'the render returned too few files')
  for (const [rel, buf] of files) {
    const target = path.join(root, rel)
    assert.ok(fs.existsSync(target), `missing template render: ${rel}`)
    assert.ok(fs.readFileSync(target).equals(buf), `drifted template render: ${rel} - run npm run sync:blocks`)
  }
})

test('the sha manifest covers every generated template file', async () => {
  const crypto = require('node:crypto')
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'templates', 'shell-blocks.json'), 'utf8'))
  assert.equal(manifest.schema, 1)
  assert.equal(manifest.generatedBy, 'coreforge blocks')
  const files = Object.entries(manifest.files)
  assert.ok(files.length >= 10, `manifest carries only ${files.length} file(s)`)
  for (const [rel, want] of files) {
    const target = path.join(root, rel)
    assert.ok(fs.existsSync(target), `manifest names a missing file: ${rel}`)
    const got = crypto.createHash('sha256').update(fs.readFileSync(target)).digest('hex')
    assert.equal(got, want, `manifest hash differs: ${rel} - run npm run sync:blocks`)
  }
})

test('the old hand-kept docs stylesheet is gone', async () => {
  const { SHELL_BLOCK_PATHS } = await load()
  for (const rel of SHELL_BLOCK_PATHS) assert.ok(!fs.existsSync(path.join(root, rel)), `stale template file: ${rel}`)
})

test('the rendered docs layout carries the shell contract, not the old H1/\\1 copy', async (t) => {
  if (!(await hasBlocks())) return t.skip('installed coreforge has no blocks seam (>=1.11.0)')
  const { renderShellBlocks } = await load()
  const files = await renderShellBlocks()
  const layout = files.get('templates/monoforge/docs/_layouts/default.html').toString('utf8')
  assert.match(layout, /data-theme=/)
  assert.match(layout, /apps-menu/)
  assert.doesNotMatch(layout, /\\1/)
})

test('the rendered publish lane is the release renderer, not the old static copy', async (t) => {
  if (!(await hasBlocks())) return t.skip('installed coreforge has no blocks seam (>=1.11.0)')
  const { renderShellBlocks } = await load()
  const files = await renderShellBlocks()
  const lane = files.get('templates/monoforge-headless/.github/workflows/publish.yml').toString('utf8')
  assert.match(lane, /mode:/)
  assert.match(lane, /gh release create.*--title "\$\{\{ github\.event\.repository\.name \}\}/)
  assert.doesNotMatch(lane, /NPM_TOKEN/)
})
