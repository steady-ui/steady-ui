import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { workbench, sha256 } from './source-utils.mjs'

const readManifest = dir => JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'))

export function checkInstalledManifest(pkg, installed) {
  const expected = readManifest(pkg)
  const actual = readManifest(installed)
  const mirrorPattern = new RegExp('^@[a-z0-9-]+/steady-ui-' + path.basename(pkg) + '$')
  assert.ok(actual.name === expected.name || mirrorPattern.test(actual.name), 'Unexpected package ' + actual.name)
  for (const field of ['version', 'type', 'exports', 'dependencies', 'peerDependencies', 'sideEffects']) {
    assert.deepEqual(actual[field], expected[field], actual.name + ': stale ' + field)
  }
  assert.deepEqual(fs.readFileSync(path.join(installed, 'AI-GUIDE.md')), fs.readFileSync(path.join(pkg, 'AI-GUIDE.md')))
  return actual
}

// Include file names as well as bytes so renames and deletions invalidate the cache.
export function inputDigest(pkg) {
  const hash = createHash('sha256')
  const manifest = readManifest(pkg)
  const files = ['package.json', 'tsconfig.build.json', 'src', ...manifest.files.filter(file => file !== 'dist')]
  const tools = ['package-lock.json', 'package.json', 'tools/source-utils.mjs', 'tools/package-artifact.mjs',
    'tools/pack-local.mjs',
    ...(path.basename(pkg) === 'studio' ? ['tools/build-steady-ui.mjs', 'tools/export-codex-source-manifest.mjs', 'tools/studio-catalog.mjs', 'tools/studio-metadata.mjs', 'tools/studio-styles.mjs', 'tools/studio-decisions.mjs', 'examples/steady-ui-usage'] : ['tools/build-steady-notes.mjs'])]
  function include(file) {
    if (fs.statSync(file).isDirectory()) {
      for (const name of fs.readdirSync(file).sort()) if (name !== '.DS_Store') include(path.join(file, name))
    } else {
      hash.update(path.relative(pkg, file).split(path.sep).join('/')).update('\0').update(sha256(fs.readFileSync(file)))
    }
  }
  for (const file of files) include(path.join(pkg, file))
  for (const file of tools) include(path.join(workbench, file))
  return hash.digest('hex')
}

export function artifactIsCurrent(pkg, archive) {
  try {
    const stamp = JSON.parse(fs.readFileSync(archive + '.json', 'utf8'))
    return stamp.inputs === inputDigest(pkg) && stamp.sha256 === sha256(fs.readFileSync(archive))
  } catch (error) {
    if (error.code === 'ENOENT' || error instanceof SyntaxError) return false
    throw error
  }
}

export function packArtifact(dir, destination) {
  const result = execFileSync('npm', ['pack', '--ignore-scripts', '--json', '--pack-destination', destination],
    { cwd: dir, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 })
  const [{ filename }] = JSON.parse(result)
  const archive = path.join(destination, filename)
  const digest = sha256(fs.readFileSync(archive))
  console.log(filename + ' · SHA-256 ' + digest)
  if (dir === destination) {
    fs.writeFileSync(archive + '.json', JSON.stringify({ inputs: inputDigest(dir), sha256: digest }) + '\n')
  }
  return archive
}
