import path from 'node:path'
import fs from 'node:fs/promises'
import ts from 'typescript-api'
import { parse } from '@babel/parser'
import { steadyCatalog } from './studio-catalog.mjs'
import { walk, workbench } from './source-utils.mjs'

import { decisions, recipes } from './studio-decisions.mjs'

// Declarations omit parameter initializers. Read just the implementing function
// from the matching source, and never evaluate application code during a build.
async function defaultsOf(dist, sourceRoot, signature, cache) {
  const declaration = signature?.declaration
  if (!declaration?.name || !ts.isIdentifier(declaration.name)) return {}
  const file = path.relative(dist, declaration.getSourceFile().fileName)
  if (file.startsWith('..') || !file.endsWith('.d.ts')) return {}
  const source = path.join(sourceRoot, file.replace(/\.d\.ts$/, '.tsx'))
  if (!cache.has(source)) {
    const code = await fs.readFile(source, 'utf8').catch(error => {
      if (error.code !== 'ENOENT') throw error
      return ''
    })
    const tree = ts.createSourceFile(source, code, ts.ScriptTarget.Latest, true)
    const functions = new Map()
    for (const node of tree.statements) {
      if (!ts.isFunctionDeclaration(node) || !node.name) continue
      const input = node.parameters[0]?.name
      if (!input || !ts.isObjectBindingPattern(input)) continue
      const defaults = {}
      for (const field of input.elements) {
        if (!field.initializer) continue
        const name = field.propertyName ?? field.name
        if (!ts.isIdentifier(name)) continue
        const value = field.initializer
        if (ts.isStringLiteralLike(value)) defaults[name.text] = { defaultValue: value.text }
        else if (ts.isNumericLiteral(value)) defaults[name.text] = { defaultValue: Number(value.text) }
        else if (value.kind === ts.SyntaxKind.TrueKeyword || value.kind === ts.SyntaxKind.FalseKeyword)
          defaults[name.text] = { defaultValue: value.kind === ts.SyntaxKind.TrueKeyword }
        else if (value.kind === ts.SyntaxKind.NullKeyword) defaults[name.text] = { defaultValue: null }
        else defaults[name.text] = { defaultExpression: value.getText(tree) }
      }
      functions.set(node.name.text, defaults)
    }
    cache.set(source, functions)
  }
  return cache.get(source).get(declaration.name.text) ?? {}
}

// Collect translator-facing keys from the exact sources shipped with the package.
// A phrase may appear in more than one context with different Chinese copy.
async function writeLabels(dist, sourceRoot) {
  const labels = new Map()
  for (const rawFile of (await fs.readdir(sourceRoot, { recursive: true })).sort()) {
    const file = rawFile.split(path.sep).join('/')
    if (!/\.tsx?$/.test(file) || file.startsWith('examples/') || file.startsWith('gallery/')) continue
    const code = await fs.readFile(path.join(sourceRoot, rawFile), 'utf8')
    if (!code.includes('useSteadyText')) continue
    walk(parse(code, { sourceType: 'module', plugins: ['jsx', 'typescript'] }), node => {
      if (node.type !== 'CallExpression' || node.callee.name !== 'translate') return
      const [en, zh] = node.arguments
      if (en.type !== 'StringLiteral' || zh.type !== 'StringLiteral') throw Error('Use literal labels in ' + file)
      const values = labels.get(en.value) ?? new Set()
      values.add(zh.value)
      labels.set(en.value, values)
    })
  }
  const entries = [...labels.keys()].sort().map(key => [key, [...labels.get(key)].sort()])
  await fs.writeFile(path.join(dist, 'labels.json'), JSON.stringify(Object.fromEntries(entries)) + '\n')
}

export async function writeStudioMetadata(dist, manifest, styles, sourceRoot = path.resolve(dist, '../src')) {
  await writeLabels(dist, sourceRoot)
  const entries = Object.entries(manifest.exports).filter(([, value]) => value.types?.endsWith('.d.ts') && !value.types.endsWith('css.d.ts'))
  const files = entries.map(([, value]) => path.resolve(dist, '..', value.types))
  const program = ts.createProgram(files, {
    target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX, skipLibCheck: true, strict: true, baseUrl: workbench,
    paths: { '*': ['node_modules/@types/*', 'node_modules/*'] },
  })
  const checker = program.getTypeChecker()
  const exported = new Map()
  const modules = {}
  for (const [i, [name]] of entries.entries()) {
    const file = program.getSourceFile(files[i])
    const symbols = checker.getExportsOfModule(checker.getSymbolAtLocation(file))
    modules[name] = symbols.map(symbol => symbol.name).sort()
    if (name === '.') for (const symbol of symbols) exported.set(symbol.name, symbol)
  }
  const normalize = s => s.replace(/[^a-z0-9]/gi, '').toLowerCase()
  const components = {}
  const sources = new Map()
  const checkTarget = target => {
    const symbol = exported.get(target)
    const resolved = symbol?.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol
    if (!(resolved?.flags & ts.SymbolFlags.Value)) throw Error('Missing runtime export for ' + target)
  }
  for (const recipe of recipes) recipe.components.forEach(checkTarget)
  for (const entry of steadyCatalog) {
    const imports = parse(entry.example, { sourceType: 'module', plugins: ['jsx', 'typescript'] }).program.body
      .filter(d => d.type === 'ImportDeclaration' && d.source.value === '@steady-ui/studio')
      .flatMap(d => d.specifiers.filter(s => s.importKind !== 'type').map(s => s.imported.name))
    const candidates = [entry.id.slice(6), entry.english].map(normalize)
    const callable = name => {
      const symbol = exported.get(name)
      return symbol && checker.getTypeOfSymbolAtLocation(symbol, symbol.declarations[0]).getCallSignatures().length > 0
    }
    const name = imports.find(n => candidates.includes(normalize(n)) && callable(n)) ??
      [...exported.keys()].find(n => candidates.includes(normalize(n)) && callable(n)) ??
      imports.find(n => n !== 'Theme' && /^[A-Z]/.test(n) && callable(n))
    const symbol = exported.get(name)
    if (!symbol) throw Error('No public component for ' + entry.id)
    const type = checker.getTypeOfSymbolAtLocation(symbol, symbol.declarations[0])
    const signature = type.getCallSignatures()[0]
    const first = signature?.parameters[0]
    const param = first && checker.getTypeOfSymbolAtLocation(first, signature.declaration ?? symbol.declarations[0])
    const props = {}
    for (const branch of param?.isUnion() ? param.types : param ? [param] : []) {
      for (const prop of branch.getProperties()) {
        if (prop.name.startsWith('__') || prop.name.startsWith('aria-') || /^on[A-Z]/.test(prop.name) &&
            prop.declarations?.every(d => d.getSourceFile().fileName.includes('/@types/react/'))) continue
        const loc = prop.declarations?.[0] ?? symbol.declarations[0]
        const propType = checker.getTypeOfSymbolAtLocation(prop, loc)
        // Recursive conditional types (notably RHF field paths) must stay symbolic in the guide.
        const recursive = (propType.isUnion() ? propType.types : [propType])
          .some(t => t.flags & ts.TypeFlags.Conditional)
        const declared = recursive && loc.type?.getText()
        const text = (declared || checker.typeToString(propType, loc, ts.TypeFormatFlags.NoTruncation))
          .replaceAll(/import\("[^"]*\/([^/"]+)"\)/g,'import("$1")')
        if (text.length > 4096) throw Error('Unbounded metadata type for ' + name + '.' + prop.name)
        const field = props[prop.name] ??= { types: [], required: !!param?.getProperty(prop.name) }
        if (name === 'Provider' && prop.name === 'messages') {
          field.keys = checker.getNonNullableType(propType).getProperties().map(item => item.name).sort()
        }
        if (!field.types.includes(text)) field.types.push(text)
        if (prop.flags & ts.SymbolFlags.Optional) field.required = false
        const description = ts.displayPartsToString(prop.getDocumentationComment(checker))
        if (description) field.description = description
      }
    }
    const defaults = await defaultsOf(dist, sourceRoot, signature, sources)
    for (const [key, value] of Object.entries(defaults)) if (Object.hasOwn(props, key)) Object.assign(props[key], value)
    const [avoidWhen, alternatives, recommendedWith] = decisions[name] ?? []
    if (!avoidWhen || !alternatives?.length || !recommendedWith?.length) throw Error('Missing selection guidance for ' + name)
    for (const target of [...alternatives, ...recommendedWith]) {
      if (name === target) throw Error('Self reference in guidance for ' + name)
      checkTarget(target)
    }
    if (!styles[name]) throw Error('Missing component styles for ' + name)
    components[entry.id] = { name, style: styles[name], title: entry.title, scenario: entry.description, behavior: entry.local.interaction,
      entries: Object.keys(modules).filter(key => modules[key].includes(name)), props,
      avoidWhen, alternatives, recommendedWith, example: entry.example, examples: entry.snippets }
  }
  await fs.writeFile(path.join(dist, 'components.json'), JSON.stringify({ version: manifest.version, modules, components, recipes, styles }) + '\n')
}
