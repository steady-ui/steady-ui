import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import postcss from 'postcss'
import { build } from 'vite'

const root = fileURLToPath(new URL('..', import.meta.url))
const repoRoot = path.resolve(root, '..')
const pkg = path.join(repoRoot, 'packages/studio')
const sourceRoot = path.join(pkg, 'src')
const workbenchEntry = path.join(root, 'index.html')

const resolveFromWorkbench = {
  name: 'resolve-studio-deps-from-workbench',
  async resolveId(source, importer, options) {
    if (!importer || source.startsWith('.') || source.startsWith('/') || source.startsWith('\0')) return null
    if (!importer.includes('/packages/studio/')) return null
    return this.resolve(source, workbenchEntry, { ...options, skipSelf: true })
  },
}

await import('./export-codex-source-manifest.mjs')
const manifest = JSON.parse(await fs.readFile(path.join(pkg, 'package.json')))
const dependencies = [...Object.keys(manifest.dependencies), ...Object.keys(manifest.peerDependencies)]
const external = id => !id.endsWith('.css') && dependencies.some(name => id === name || id.startsWith(name + '/'))
const sourceEntry = name => path.join(sourceRoot, name)
const dist = path.join(pkg, 'dist')
const subpaths = Object.fromEntries(['core', 'charts', 'editor', 'agent', 'finance', 'button']
  .map(name => [name, sourceEntry(name + '-entry.ts')]))

async function walkFiles(dir, prefix = '') {
  const entries = await fs.readdir(dir, { withFileTypes: true })
  const out = []
  for (const entry of entries) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name
    if (entry.isDirectory()) out.push(...await walkFiles(path.join(dir, entry.name), rel))
    else if (entry.isFile()) out.push(rel)
  }
  return out
}

const library = await build({
  root, configFile: false, publicDir: false, plugins: [resolveFromWorkbench],
  build: {
    outDir: dist, emptyOutDir: true, sourcemap: false,
    // Preserve module boundaries so a barrel import does not pull in sibling components.
    lib: {entry: {
      index: sourceEntry('index.ts'), locales: sourceEntry('locales.ts'), 'common-icons': sourceEntry('common-icons.tsx'), icons: sourceEntry('icons.tsx'), templates: sourceEntry('templates.tsx'),
      ...subpaths, 'return-curve': sourceEntry('return-curve.tsx'),
    }, formats: ['es'], fileName: (_format, name) => name + '.js', cssFileName: 'styles'},
    // Keep public entry files separate from hashed, private implementation chunks.
    rollupOptions: {external, output: {
      preserveModules: true, preserveModulesRoot: sourceRoot,
      chunkFileNames: 'chunks/[name]-[hash].js',
    }},
  },
})

// Use the entry's actual dependency graph for CSS. All JS entries share module identity.
const sheets = new Map()
for (const [name, entry] of Object.entries(subpaths)) {
  const result = await build({
    root, configFile: false, publicDir: false, logLevel: 'error', plugins: [resolveFromWorkbench],
    build: {
      write: false, lib: {entry, formats: ['es'], cssFileName: 'styles'},
      rollupOptions: {external},
    },
  })
  const [bundle] = Array.isArray(result) ? result : [result]
  const css = bundle.output.find(asset => asset.type === 'asset' && asset.fileName === 'styles.css')
  if (!css) throw new Error(name + ' produced no stylesheet')
  await fs.mkdir(path.join(dist, name), {recursive: true})
  sheets.set(name, css.source.toString())
}
// Factor out complete top-level rules common to every subpath, preserving cascade order.
const [base, ...others] = sheets.values()
let end = 0
while (end < base.length && others.every(css => base[end] === css[end])) end++
const rules = postcss.parse(base).nodes
const boundary = rules.findLast(rule => rule.source.start.offset <= end)?.source.start.offset ?? 0
if (boundary > 0) await fs.writeFile(path.join(dist, 'base.css'), base.slice(0,boundary))
for (const [name, css] of sheets) {
  const text = boundary > 0 ? '@import "../base.css";\n' + css.slice(boundary) : css
  await fs.writeFile(path.join(dist, name, 'styles.css'), text)
}
await fs.copyFile(sourceEntry('icons.css'), path.join(dist, 'icons.css'))
await fs.copyFile(sourceEntry('return-curve.css'), path.join(dist, 'return-curve.css'))
const types = spawnSync(path.join(root, 'node_modules/.bin/tsc'), ['-p', path.join(pkg, 'tsconfig.build.json')], {cwd: root, encoding: 'utf8'})
if (types.status !== 0) throw new Error(types.stdout + types.stderr)
// tsc emits the source imports, while the library bundles styles into its public CSS entries.
// Keep declaration-to-declaration links resolvable for both Bundler and NodeNext consumers.
const declarations = new Set((await walkFiles(dist)).filter(name => name.endsWith('.d.ts')))
for (const relName of declarations) {
  const file = path.join(dist, relName)
  const dir = path.posix.dirname(relName)
  const source = await fs.readFile(file, 'utf8')
  const emitted = source.replace(/^import ['"][^'"\n]+\.css['"];\r?\n/gm, '')
    .replace(/(\bfrom\s+|\bimport\(\s*)(['"])(\.\.?\/[^'"\n]+)\2/g, (match, prefix, quote, modulePath) => {
      if (modulePath.endsWith('.js') || modulePath.endsWith('.json')) return match
      const target = path.posix.normalize(path.posix.join(dir, modulePath))
      return declarations.has(target + '.d.ts') ? prefix + quote + modulePath + '.js' + quote : match
    })
  if (emitted !== source) await fs.writeFile(file, emitted)
}
await fs.writeFile(path.join(pkg, 'dist/styles.css.d.ts'), 'export {}\n')

// Copy canonical CSS files for per-component ./styles/* entries, preserving relative @import paths
// while stripping leading build-provenance header comments from emitted package files.
const stripLeadingCssComments = text => text.replace(/^(?:\s*\/\*[\s\S]*?\*\/\s*)+/, '')
const cssFiles = (await walkFiles(sourceRoot))
  .filter(rel => rel.endsWith('.css') && !rel.startsWith('examples/') && !rel.startsWith('gallery/'))
  .sort()
const cssLock = []
for (const rel of cssFiles) {
  const raw = await fs.readFile(path.join(sourceRoot, rel), 'utf8')
  const emitted = Buffer.from(stripLeadingCssComments(raw), 'utf8')
  const destination = path.join(dist, 'css', rel)
  await fs.mkdir(path.dirname(destination), {recursive: true})
  await fs.writeFile(destination, emitted)
  cssLock.push({path: 'packages/studio/src/' + rel, sha256: createHash('sha256').update(emitted).digest('hex')})
}
await fs.writeFile(path.join(dist, 'css-manifest.json'), JSON.stringify({sourceRoot: 'packages/studio/src', files: cssLock}, null, 2) + '\n')

const { writeStudioMetadata } = await import('./studio-metadata.mjs')
const { writeStudioStyles } = await import('./studio-styles.mjs')
const styles = await writeStudioStyles(dist, sourceRoot, (Array.isArray(library) ? library[0] : library).output)
await writeStudioMetadata(dist, manifest, styles, sourceRoot)
console.log(`Built ${manifest.name} (${cssLock.length} canonical CSS modules).`)
