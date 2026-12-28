import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { artifactIsCurrent, checkInstalledManifest, inputDigest } from '../tools/package-artifact.mjs'
import { sha256, workbench } from '../tools/source-utils.mjs'

for (const name of ['studio', 'notes']) {
  const pkg = path.resolve(workbench, '../packages', name)
  const manifest = JSON.parse(fs.readFileSync(path.join(pkg, 'package.json'), 'utf8'))
  test(name + ' documentation links the current archive and records the version', () => {
    const readme = fs.readFileSync(path.join(pkg, 'README.md'), 'utf8')
    const archives = [...readme.matchAll(/steady-ui-(studio|notes)-([\d.]+)\.tgz/g)]
    assert.ok(archives.length > 0)
    for (const [, kind, version] of archives) {
      assert.equal(kind, name)
      assert.equal(version, manifest.version)
    }
    const changes = fs.readFileSync(path.resolve(workbench, '../CHANGELOG.md'), 'utf8').toLowerCase()
    assert.ok(changes.includes('## ' + name + ' ' + manifest.version + ' '))
  })

  test(name + ' rejects outdated package metadata even at the same version', t => {
    const copy = fs.mkdtempSync(path.join(os.tmpdir(), 'steady-manifest-'))
    t.after(() => fs.rmSync(copy, { recursive: true, force: true }))
    const write = patch => fs.writeFileSync(path.join(copy, 'package.json'), JSON.stringify({ ...manifest, ...patch }))
    fs.copyFileSync(path.join(pkg, 'AI-GUIDE.md'), path.join(copy, 'AI-GUIDE.md'))
    write({ name: '@acme/steady-ui-' + name })
    checkInstalledManifest(pkg, copy)
    write({ version: '0.0.0' })
    assert.throws(() => checkInstalledManifest(pkg, copy), /stale version/)
    write({ peerDependencies: { react: '*' } })
    assert.throws(() => checkInstalledManifest(pkg, copy), /stale peerDependencies/)
  })
}

test('installer invalidates missing, corrupted or stale local tarballs', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'steady-package-cache-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const pkg = path.join(dir, 'notes')
  fs.mkdirSync(path.join(pkg, 'src'), { recursive: true })
  fs.writeFileSync(path.join(pkg, 'package.json'), '{"files":["dist"]}')
  fs.writeFileSync(path.join(pkg, 'tsconfig.build.json'), '{}')
  const src = path.join(pkg, 'src/index.ts')
  fs.writeFileSync(src, 'export const a = 1')
  const archive = path.join(pkg, 'fixture.tgz')
  fs.writeFileSync(archive, 'v1')
  assert.equal(artifactIsCurrent(pkg, archive), false)
  fs.writeFileSync(archive + '.json', JSON.stringify({ inputs: inputDigest(pkg), sha256: sha256('v1') }))
  assert.equal(artifactIsCurrent(pkg, archive), true)
  fs.writeFileSync(archive, 'corrupt')
  assert.equal(artifactIsCurrent(pkg, archive), false)
  fs.writeFileSync(archive, 'v1')
  fs.writeFileSync(src, 'export const a = 2')
  assert.equal(artifactIsCurrent(pkg, archive), false)
})
