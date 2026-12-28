import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { parse } from '@babel/parser'
import { walk, workbench } from './source-utils.mjs'

const native = { input: 'Input', textarea: 'Textarea', button: 'Button', select: 'Select', table: 'Table' }
const overrides = new Set(['background', 'backgroundColor', 'borderRadius', 'boxShadow'])

export function recommendStudio(query, recipes) {
  const value = query.toLowerCase()
  return recipes.filter(row => row.id === value || row.keywords.some(word => value.includes(word)))
}

export function checkStudioSource(source, modules, styles) {
  const ast = parse(source, {sourceType: 'module', plugins: ['typescript', 'jsx']})
  const issues = []
  const bindings = new Map()
  const namespaces = new Set()
  const canonical = name => name.replace(/^Steady(?=[A-Z])/, '')
  const resolve = tag => tag.type === 'JSXMemberExpression' && namespaces.has(tag.object.name)
    ? canonical(tag.property.name) : bindings.get(tag.name)
  const report = (node, message) => issues.push(node.loc.start.line + '  ' + message)
  for (const node of ast.program.body) {
    if (node.type !== 'ImportDeclaration') continue
    const entry = node.source.value.replace(/^@(?:steady-ui\/studio|[a-z0-9-]+\/steady-ui-studio)(?=\/|$)/, '.')
    if (entry === node.source.value || entry.endsWith('.json')) continue
    if (entry.startsWith('./styles/')) {
      const component = entry.slice('./styles/'.length).replace(/\.css$/, '')
      if (!/^[A-Z]/.test(component) || !(styles ? Object.hasOwn(styles, component) : modules['.']?.includes(component))) report(node, '未知组件样式 ' + component)
      continue
    }
    if (entry.endsWith('.css')) continue
    if (!Object.hasOwn(modules, entry)) report(node, '未知 Studio 入口 ' + entry)
    else for (const spec of node.specifiers) {
      if (spec.type === 'ImportNamespaceSpecifier') namespaces.add(spec.local.name)
      if (spec.type !== 'ImportSpecifier') continue
      const name = spec.imported.name ?? spec.imported.value
      if (!modules[entry].includes(name)) report(spec, entry + ' 未导出 ' + name)
      else bindings.set(spec.local.name, canonical(name))
    }
  }
  walk(ast, node => {
    if (node.type === 'JSXElement') {
      const parent = resolve(node.openingElement.name)
      for (const child of node.children) {
        if (child.type !== 'JSXElement') continue
        const target = resolve(child.openingElement.name)
        if (parent === 'Card' && ['SeriesChart','CompositeChart','MatrixChart','RankedChart'].includes(target))
          report(child, target + ' 自带卡片，请移除外层 Card')
        if (parent === 'PageShell' && target === 'PageShell') report(child, 'PageShell 只用于独立页面，避免重复嵌套')
        if (parent === 'Form' && target === 'Form') report(child, 'Form 内使用 FormField 或 FormList，避免嵌套表单')
      }
    }
    if (node.type !== 'JSXOpeningElement') return
    const tag = node.name.name
    if (Object.hasOwn(native, tag)) report(node, '优先使用 ' + native[tag])
    const name = resolve(node.name)
    if (!name) return
    for (const attr of node.attributes) {
      if (name === 'Alert' && attr.name?.name === 'description') report(attr, 'Alert 正文请传入 children')
      if (name === 'Toast' && attr.name?.name === 'message') report(attr, 'Toast 请传入 text')
      if (name === 'RadialBarChart' && attr.name?.name === 'semiCircle') report(attr, '请迁移为 variant="semi"')
      if (attr.name?.name !== 'style' || attr.value?.expression?.type !== 'ObjectExpression') continue
      for (const prop of attr.value.expression.properties) {
        const key = prop.key?.name ?? prop.key?.value
        if (['Theme','Provider'].includes(name) && ['background','backgroundColor'].includes(key) &&
            /^var\(--cx-(workspace-surface|card-surface|elevated)\)$/.test(prop.value?.value)) continue
        if (overrides.has(key)) report(prop, '请保留 ' + name + ' 的默认 ' + key)
      }
    }
  })
  return issues
}

if (import.meta.main) {
  const [command, query] = process.argv.slice(2)
  const filename = path.resolve(workbench, '../packages/studio/dist/components.json')
  const { components, modules, recipes, styles } = JSON.parse(await readFile(filename))
  if (!query) throw Error('studio:assist -- choose 场景 | search 关键词 | props 组件名 | example 组件名 | check 文件.tsx')
  if (command === 'check') {
    const issues = checkStudioSource(await readFile(query, 'utf8'), modules, styles)
    for (const issue of issues) console.error(query + ':' + issue)
    if (issues.length) process.exitCode = 1
    else console.log('Studio JSX checks passed')
  } else if (command === 'choose') {
    const matches = recommendStudio(query, recipes)
    console.log(JSON.stringify({ recommended: matches[0] ?? null, alternatives: matches.slice(1) }, null, 2))
  } else if (command === 'search') {
    const results = Object.entries(components).filter(([id, row]) =>
      [id, row.name, row.title, row.scenario, row.behavior].join(' ').toLowerCase().includes(query.toLowerCase()))
    console.log(JSON.stringify(results.map(([id, {name, scenario, entries, style, avoidWhen, alternatives, recommendedWith}]) =>
      ({id, name, scenario, entries, style, avoidWhen, alternatives, recommendedWith})), null, 2))
  } else {
    const item = components[query] ?? Object.values(components).find(row => row.name === query || 'Steady' + row.name === query)
    if (!item || !['props','example'].includes(command)) throw Error('请检查命令或组件名')
    console.log(command === 'props' ? JSON.stringify(item.props, null, 2) : item.example)
  }
}
