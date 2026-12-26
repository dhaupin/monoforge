#!/usr/bin/env node
// scripts/render-shell-blocks.mjs - regenerate the shell-owned template files
// from the installed coreforge, or refuse drift with --check.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderShellBlocks, SHELL_BLOCK_PATHS } from '../src/shell-blocks.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const MANIFEST = join(ROOT, 'templates', 'shell-blocks.json')
const check = process.argv.includes('--check')
const sha = (buf) => createHash('sha256').update(buf).digest('hex')
let files
let unavailable = null
try {
  files = await renderShellBlocks()
} catch (e) {
  if (!check) throw e
  unavailable = e.message
}
const stale = SHELL_BLOCK_PATHS.filter((rel) => existsSync(join(ROOT, rel)))
if (check) {
  const drift = []
  let locked = null
  try {
    locked = JSON.parse(readFileSync(MANIFEST, 'utf8'))
  } catch (e) {
    drift.push(`templates/shell-blocks.json: ${e.code === 'ENOENT' ? 'missing - run npm run sync:blocks' : 'not valid JSON'}`)
  }
  if (locked) {
    for (const [rel, want] of Object.entries(locked.files ?? {})) {
      const target = join(ROOT, rel)
      if (!existsSync(target)) drift.push(`${rel}: missing`)
      else if (sha(readFileSync(target)) !== want) drift.push(`${rel}: differs from the recorded render`)
    }
  }
  if (files) {
    for (const [rel, buf] of files) {
      const target = join(ROOT, rel)
      if (!existsSync(target) || !readFileSync(target).equals(buf)) drift.push(`${rel}: differs from the installed coreforge render`)
    }
  }
  for (const rel of stale) drift.push(`${rel}: stale hand-kept file`)
  if (drift.length) {
    console.error(`shell-blocks: FAIL (${drift.length} drifted file(s))`)
    for (const rel of drift) console.error(`  ${rel}`)
    console.error('run `npm run sync:blocks` to regenerate from the installed coreforge')
    process.exit(1)
  }
  const source = files ? `current from coreforge (${files.size} file(s))` : `manifest-current; ${unavailable} - install coreforge >=1.11.0 to compare a fresh render`
  console.log(`shell-blocks: PASS (${source})`)
  process.exit(0)
}
if (unavailable) throw new Error(unavailable)
const manifest = { schema: 1, generatedBy: 'coreforge blocks', files: {} }
for (const [rel, buf] of [...files].sort(([a], [b]) => a.localeCompare(b))) {
  const target = join(ROOT, rel)
  mkdirSync(dirname(target), { recursive: true })
  const tmp = `${target}.tmp`
  writeFileSync(tmp, buf)
  renameSync(tmp, target)
  manifest.files[rel] = sha(buf)
}
for (const rel of stale) rmSync(join(ROOT, rel), { force: true })
mkdirSync(dirname(MANIFEST), { recursive: true })
const tmp = `${MANIFEST}.tmp`
writeFileSync(tmp, JSON.stringify(manifest, null, 2) + '\n')
renameSync(tmp, MANIFEST)
console.log(`shell-blocks: wrote ${files.size} file(s) from coreforge + a sha manifest`)
