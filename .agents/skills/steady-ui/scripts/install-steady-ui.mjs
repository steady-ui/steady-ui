#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { artifactIsCurrent } from '../../../../workbench/tools/package-artifact.mjs'

const scriptDir = path.dirname(fs.realpathSync(fileURLToPath(import.meta.url)))
const repoRoot = path.resolve(scriptDir, '../../../..')
const workbenchDir = path.join(repoRoot, 'workbench')

function loadMirrorEnv() {
  const env = {}
  const file = path.join(repoRoot, '.env.mirror')
  if (!fs.existsSync(file)) return env
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq <= 0) continue
    const key = trimmed.slice(0, eq).trim()
    const val = trimmed.slice(eq + 1).trim().replace(/^(['"])(.*)\1$/, '$2')
    env[key] = val
  }
  return env
}

const fileEnv = loadMirrorEnv()
const envOf = (key) => process.env[key] || fileEnv[key] || ''

const PACKAGES = {
  studio: {
    dir: path.join(repoRoot, 'packages/studio'),
    mirrorSuffix: 'steady-ui-studio',
    packScript: 'pack:steady-ui',
    buildScript: 'build:steady-ui',
  },
  notes: {
    dir: path.join(repoRoot, 'packages/notes'),
    mirrorSuffix: 'steady-ui-notes',
    packScript: 'pack:notes',
    buildScript: 'build:notes',
  },
}

function usage() {
  console.log(`Usage:
  node install-steady-ui.mjs <studio|notes|both> --target <project-dir> [--npm | --vendor | --mirror] [--repack] [--mode npm|tgz|vendor|mirror|file] [--dry-run]

Options:
  --target <dir>                 Target React project directory (defaults to current working directory)
  --npm                          Install published packages directly from public npm (@steady-ui/*)
  --vendor                       Copy .tgz into <target>/vendor/ and install via relative file:vendor/...
  --mirror / --tnpm              Install from a private mirror registry aliased as @steady-ui/*
  --registry <url>               Private mirror registry URL (or STEADY_MIRROR_REGISTRY / .env.mirror)
  --scope <@org>                 Private mirror package scope (or STEADY_MIRROR_SCOPE / .env.mirror)
  --repack                       Rebuild and repack fresh tarball(s) in the local repo before installing
  --mode npm|tgz|vendor|mirror|file  Explicit install mode (default: tgz)
  --dry-run                      Print resolved paths and install command without modifying files`)
}

const args = process.argv.slice(2)
if (!args.length || args.includes('-h') || args.includes('--help')) {
  usage()
  process.exit(args.length ? 0 : 1)
}

const selector = args[0]
const selectedKeys = selector === 'both' ? ['studio', 'notes'] : PACKAGES[selector] ? [selector] : null
if (!selectedKeys) {
  console.error(`Unknown package selector "${selector}". Expected: studio, notes, or both.`)
  process.exit(1)
}

let targetDir = process.cwd()
let repack = false
let mode = 'tgz'
let dryRun = false
let mirrorRegistry = envOf('STEADY_MIRROR_REGISTRY')
let mirrorScope = envOf('STEADY_MIRROR_SCOPE')

for (let i = 1; i < args.length; i++) {
  const arg = args[i]
  if (arg === '--target') {
    targetDir = path.resolve(args[++i] ?? '')
  } else if (arg === '--npm') {
    mode = 'npm'
  } else if (arg === '--tnpm' || arg === '--mirror') {
    mode = 'mirror'
  } else if (arg === '--vendor') {
    mode = 'vendor'
  } else if (arg === '--registry') {
    mirrorRegistry = args[++i] ?? ''
  } else if (arg === '--scope') {
    mirrorScope = args[++i] ?? ''
  } else if (arg === '--repack') {
    repack = true
  } else if (arg === '--mode') {
    const raw = args[++i] ?? ''
    mode = raw === 'tnpm' ? 'mirror' : raw
  } else if (arg === '--dry-run') {
    dryRun = true
  } else {
    console.error(`Unknown option: ${arg}`)
    process.exit(1)
  }
}

if (!['npm', 'tgz', 'vendor', 'mirror', 'file'].includes(mode)) {
  console.error(`Invalid --mode "${mode}". Expected "npm", "tgz", "vendor", "mirror", or "file".`)
  process.exit(1)
}

if (mode === 'mirror') {
  if (mirrorScope && !mirrorScope.startsWith('@')) mirrorScope = '@' + mirrorScope
  if (!mirrorRegistry || !mirrorScope) {
    console.error('Private mirror install requires --registry & --scope (or STEADY_MIRROR_REGISTRY & STEADY_MIRROR_SCOPE / .env.mirror).')
    process.exit(1)
  }
}

const targetPkgJson = path.join(targetDir, 'package.json')
if (!fs.existsSync(targetPkgJson)) {
  console.error(`Target project package.json not found at: ${targetPkgJson}`)
  process.exit(1)
}

function run(command, cmdArgs, cwd) {
  if (dryRun) {
    console.log(`[dry-run] (cd ${cwd} && ${command} ${cmdArgs.join(' ')})`)
    return
  }
  const result = spawnSync(command, cmdArgs, { cwd, stdio: 'inherit' })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
}

function detectPackageManager(dir) {
  if (fs.existsSync(path.join(dir, 'pnpm-lock.yaml'))) return { bin: 'pnpm', add: ['add'] }
  if (fs.existsSync(path.join(dir, 'yarn.lock'))) return { bin: 'yarn', add: ['add'] }
  return { bin: 'npm', add: ['install'] }
}

const installSpecs = []
const summaries = []
const vendorDir = path.join(targetDir, 'vendor')

for (const key of selectedKeys) {
  const info = PACKAGES[key]
  const manifest = JSON.parse(fs.readFileSync(path.join(info.dir, 'package.json'), 'utf8'))
  const slug = manifest.name.replace(/^@/, '').replace('/', '-')
  const tgzName = `${slug}-${manifest.version}.tgz`
  const tgzPath = path.join(info.dir, tgzName)
  const mirrorName = mirrorScope ? `${mirrorScope}/${info.mirrorSuffix}` : ''

  if (mode === 'npm') {
    installSpecs.push(`${manifest.name}@${manifest.version}`)
  } else if (mode === 'mirror') {
    installSpecs.push(`${manifest.name}@npm:${mirrorName}@${manifest.version}`)
  } else if (mode === 'tgz' || mode === 'vendor') {
    if (repack || !artifactIsCurrent(info.dir, tgzPath)) {
      console.log(`Packing ${manifest.name}@${manifest.version}...`)
      run('npm', ['run', info.packScript], workbenchDir)
    }
    if (mode === 'vendor') {
      const destPath = path.join(vendorDir, tgzName)
      if (dryRun) {
        console.log(`[dry-run] copy ${tgzPath} -> ${destPath}`)
      } else {
        fs.mkdirSync(vendorDir, { recursive: true })
        fs.copyFileSync(tgzPath, destPath)
      }
      installSpecs.push(`file:vendor/${tgzName}`)
    } else {
      installSpecs.push(tgzPath)
    }
  } else {
    if (repack || !fs.existsSync(path.join(info.dir, 'dist/index.js'))) {
      console.log(`Building ${manifest.name}@${manifest.version}...`)
      run('npm', ['run', info.buildScript], workbenchDir)
    }
    installSpecs.push(`file:${info.dir}`)
  }

  summaries.push({
    name: manifest.name,
    mirrorName,
    version: manifest.version,
    guide: path.join(targetDir, 'node_modules', manifest.name, 'AI-GUIDE.md'),
    styleImport: `${manifest.name}/styles.css`,
    vendorFile: mode === 'vendor' ? path.join(vendorDir, tgzName) : null,
  })
}

const pm = detectPackageManager(targetDir)

function findWorkspaceRoot(dir) {
  let cursor = path.dirname(dir)
  while (cursor !== path.dirname(cursor)) {
    const pkgFile = path.join(cursor, 'package.json')
    if (fs.existsSync(pkgFile)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(pkgFile, 'utf8'))
        if (Array.isArray(parsed.workspaces) && parsed.workspaces.length > 0) {
          return { root: cursor, workspaceRel: path.relative(cursor, dir) }
        }
      } catch { /* ignore malformed ancestor package.json */ }
    }
    cursor = path.dirname(cursor)
  }
  return null
}

const ws = mode === 'mirror' && pm.bin === 'npm' ? findWorkspaceRoot(targetDir) : null
console.log(`Installing into ${targetDir} via ${pm.bin}${mode === 'mirror' ? ` (registry ${mirrorRegistry})` : ''}...`)
if (mode === 'mirror') {
  if (pm.bin === 'npm') {
    const npmArgs = ['install', ...(ws ? ['-w', ws.workspaceRel] : []), '--min-release-age=0', `--registry=${mirrorRegistry}`, ...installSpecs]
    run('npm', npmArgs, ws ? ws.root : targetDir)
  } else {
    run(pm.bin, [...pm.add, `--registry=${mirrorRegistry}`, ...installSpecs], targetDir)
  }
} else {
  run(pm.bin, [...pm.add, ...installSpecs], targetDir)
}

console.log('\nReady to use:')
for (const item of summaries) {
  console.log(`- ${item.name}@${item.version}${mode === 'mirror' ? ` (aliased from ${item.mirrorName})` : ''}`)
  if (item.vendorFile) console.log(`  Vendored: ${item.vendorFile} (remember to commit vendor/*.tgz for CI/teammates)`)
  console.log(`  Styles: import '${item.styleImport}'`)
  console.log(`  AI Guide: ${item.guide}`)
}
