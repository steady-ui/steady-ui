import fs from 'node:fs/promises'
import path from 'node:path'
import { workbench, sha256 } from './source-utils.mjs'

async function walkDir(dir, prefix = '') {
  const out = []
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const rel = prefix ? prefix + '/' + entry.name : entry.name
    if (entry.isDirectory()) out.push(...await walkDir(path.join(dir, entry.name), rel))
    else if (entry.isFile()) out.push(rel)
  }
  return out
}

export async function componentAuditContract() {
  const files = {}
  for (const name of await walkDir(path.join(workbench, '../packages/studio/src'))) {
    if (!/\.(tsx?|mjs|css|json)$/.test(name)) continue
    const file = '../packages/studio/src/' + name
    files[file] = sha256(await fs.readFile(path.join(workbench, file)))
  }
  for (const file of ['package.json', 'package-lock.json', '../packages/studio/package.json', 'tools/source-utils.mjs']) {
    files[file] = sha256(await fs.readFile(path.join(workbench, file)))
  }
  const ordered = Object.fromEntries(Object.entries(files).sort(([a], [b]) => a.localeCompare(b)))
  return { algorithm: 'sha256', files: ordered, digest: sha256(JSON.stringify(ordered)) }
}

export function changedContractFiles(before, after) {
  return [...new Set([...Object.keys(before.files), ...Object.keys(after.files)])]
    .filter((file) => before.files[file] !== after.files[file])
}
