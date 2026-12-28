import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import { build } from 'vite'

const root = fileURLToPath(new URL('..', import.meta.url))
const pkg = path.resolve(root, '../packages/notes')
const dist = path.join(pkg, 'dist')
const source = path.join(pkg, 'src')
const manifest = JSON.parse(await fs.readFile(path.join(pkg, 'package.json'), 'utf8'))
const externals = Object.keys({ ...manifest.dependencies, ...manifest.peerDependencies })

await build({
  root,
  configFile: false,
  publicDir: false,
  plugins: [{
    name: 'notes-package-boundary',
    generateBundle(_options, bundle) {
      for (const output of Object.values(bundle)) {
        if (output.type !== 'chunk') continue
        for (const id of Object.keys(output.modules)) {
          if (id.startsWith('\0')) continue
          const relative = path.relative(source, id.split('?')[0])
          if (relative.startsWith('..') || relative.startsWith('gallery/')) this.error('Non-package module in Notes: ' + id)
        }
      }
    },
  }],
  build: {
    outDir: dist,
    emptyOutDir: true,
    lib: {
      entry: { index: path.join(source, 'index.ts'), templates: path.join(source, 'templates.tsx') },
      formats: ['es'],
      fileName: (_format, name) => name + '.js',
      cssFileName: 'styles',
    },
    rollupOptions: {
      external: id => externals.some(name => id === name || id.startsWith(name + '/')),
      preserveEntrySignatures: 'allow-extension',
      output: {
        codeSplitting: {
          groups: [{
            debugName: 'notes source modules by layer',
            name(id) {
              const relative = path.relative(source, id.split('?')[0])
              if (relative.startsWith('..') || !relative.includes(path.sep)) return null
              const isTemplate = relative.startsWith('templates' + path.sep) || relative === path.join('editor', 'writing-template.tsx')
              return isTemplate ? 'notes-templates' : 'notes-core'
            },
            // Template dependencies stay in the shared core chunk.
            includeDependenciesRecursively: false,
          }],
        },
      },
    },
  },
})

const types = spawnSync(path.join(root, 'node_modules/.bin/tsc'), ['-p', path.join(pkg, 'tsconfig.build.json')], {
  cwd: root, encoding: 'utf8',
})
if (types.status !== 0) throw new Error(types.error ?? types.stdout + types.stderr)

// The public stylesheet contains these side-effect imports. ESM .js specifiers
// in the TS sources also let NodeNext resolve the emitted declaration graph.
for (const name of await fs.readdir(dist, { recursive: true })) {
  if (!name.endsWith('.d.ts')) continue
  const filename = path.join(dist, name)
  const content = await fs.readFile(filename, 'utf8')
  const clean = content.replace(/^import ['"][^'"\n]+\.css['"];?\r?\n/gm, '')
  if (content !== clean) await fs.writeFile(filename, clean)
}
await fs.writeFile(path.join(dist, 'styles.css.d.ts'), 'export {}\n')
console.log('Built ' + manifest.name + ' v' + manifest.version)
