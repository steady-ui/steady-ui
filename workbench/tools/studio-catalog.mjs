import path from 'node:path'
import { build } from 'vite'
import { workbench as root } from './source-utils.mjs'

// Resolve the same raw TSX files and generated finance snippets as the gallery.
const workbenchEntry = path.join(root, 'index.html')
const catalogBuild = await build({
  root, configFile: false, logLevel: 'error', publicDir: false,
  plugins: [{
    name: 'resolve-studio-deps-from-workbench',
    async resolveId(source, importer, options) {
      if (!importer || source.startsWith('.') || source.startsWith('/') || source.startsWith('\0')) return null
      if (!importer.includes('/packages/studio/')) return null
      return this.resolve(source, workbenchEntry, { ...options, skipSelf: true })
    },
  }],
  build: { ssr: '../packages/studio/src/gallery/catalog.ts', write: false, minify: false },
})
const catalogCode = catalogBuild.output.find(chunk => chunk.isEntry).code
export const { steadyCatalog } = await import('data:text/javascript;base64,' + Buffer.from(catalogCode).toString('base64'))
