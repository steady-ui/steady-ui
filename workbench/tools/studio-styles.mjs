import fs from 'node:fs/promises'
import path from 'node:path'
import { parse } from '@babel/parser'

// Follow the emitted modules, not the source barrels. A re-export of one control
// must not pull the styles of every control in the original barrel with it.
export async function writeStudioStyles(dist, sourceRoot, output) {
  const chunks = new Map(output.filter(item => item.type === 'chunk').map(c => [c.fileName, c]))
  const root = chunks.get('index.js')
  const bindings = new Map()
  const entries = new Map()
  for (const decl of parse(root.code, {sourceType:'module'}).program.body) {
    if (decl.type === 'ImportDeclaration' && decl.source.value.startsWith('.')) {
      for (const spec of decl.specifiers) bindings.set(spec.local.name, path.posix.normalize(decl.source.value))
    }
    if (decl.type === 'ExportNamedDeclaration') {
      for (const spec of decl.specifiers) {
        const name = spec.exported.name
        if (/^[A-Z]/.test(name) && bindings.has(spec.local.name)) entries.set(name, bindings.get(spec.local.name))
      }
    }
  }
  const direct = new Map()
  for (const [id, chunk] of chunks) {
    const sheets = []
    for (const file of Object.keys(chunk.modules)) {
      if (!file.startsWith(sourceRoot + path.sep) || !/\.tsx?$/.test(file)) continue
      const code = await fs.readFile(file, 'utf8')
      if (!code.includes('.css')) continue
      for (const node of parse(code,{sourceType:'module',plugins:['jsx','typescript']}).program.body) {
        if (node.type !== 'ImportDeclaration' || !node.source.value.endsWith('.css')) continue
        const relative = node.source.value
        const target = relative.startsWith('.') ?
          '../css/' + path.relative(sourceRoot, path.resolve(path.dirname(file), relative)).split(path.sep).join('/') : relative
        sheets.push(target)
      }
    }
    direct.set(id, sheets)
  }
  const styles = {}
  const folder = path.join(dist, 'styles')
  await fs.mkdir(folder, {recursive:true})
  for (const [name, entry] of entries) {
    const visited = new Set()
    const sheets = new Set()
    function visit(id) {
      const chunk = chunks.get(id)
      if (!chunk || visited.has(id)) return
      visited.add(id)
      chunk.imports.forEach(visit)
      for (const sheet of direct.get(id)) sheets.add(sheet)
      chunk.dynamicImports.forEach(visit)
    }
    visit(entries.get('Provider'))
    visit(entry)
    if (!sheets.has('../css/tokens/tokens.css')) throw Error('Missing theme for ' + name)
    styles[name] = './styles/' + name
    // The JS side-effect imports let bundlers deduplicate shared sheets across
    // components. A stylesheet alternative supports CSS-only entry points.
    await fs.writeFile(path.join(folder, name + '.js'), [...sheets].map(file => 'import "' + file + '";\n').join(''))
    await fs.writeFile(path.join(folder, name + '.css'), [...sheets].map(file => '@import "' + file + '";\n').join(''))
  }
  return styles
}
