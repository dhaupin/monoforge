#!/usr/bin/env node
// scripts/render-shell-blocks.mjs - regenerate the shell-owned template files
// from the installed coreforge, or refuse drift with --check.
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderShellBlocks, SHELL_BLOCK_PATHS } from '../src/shell-blocks.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const check = process.argv.includes('--check')
let files
let unavailable = null
try {
  files = await renderShellBlocks()
} catch (e) {
  if (!check) throw e
  unavailable = e.message
}
if (unavailable) {
  console.log(`shell-blocks: SKIP (${unavailable} - install coreforge >=1.11.0 to grade the copies)`)
  process.exit(0)
}
const stale = SHELL_BLOCK_PATHS.filter((rel) => existsSync(join(ROOT, rel)))
const drift = []
if (check) {
  for (const [rel, buf] of files) {
    const target = join(ROOT, rel)
    if (!existsSync(target) || !readFileSync(target).equals(buf)) drift.push(rel)
  }
  for (const rel of stale) drift.push(rel)
  if (drift.length) {
    console.error(`shell-blocks: FAIL (${drift.length} drifted file(s))`)
    for (const rel of drift) console.error(`  ${rel}`)
    console.error('run `npm run sync:blocks` to regenerate from the installed coreforge')
    process.exit(1)
  }
  console.log(`shell-blocks: PASS (${files.size} file(s) current from coreforge)`)
  process.exit(0)
}
for (const [rel, buf] of files) {
  const target = join(ROOT, rel)
  mkdirSync(dirname(target), { recursive: true })
  const tmp = `${target}.tmp`
  writeFileSync(tmp, buf)
  renameSync(tmp, target)
}
for (const rel of stale) rmSync(join(ROOT, rel), { force: true })
console.log(`shell-blocks: wrote ${files.size} file(s) from coreforge`)
