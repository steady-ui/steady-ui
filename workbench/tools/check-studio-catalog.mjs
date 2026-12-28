import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { tmpdir } from 'node:os'
import fs from 'node:fs/promises'
import path from 'node:path'
import { parse } from '@babel/parser'
import { launchTestBrowser } from './test-browser.mjs'
import { sha256, workbench, walk } from './source-utils.mjs'
import { artifactIsCurrent } from './package-artifact.mjs'
import { compareImages } from './studio-visuals.mjs'

const baselines = path.join(workbench, 'quality/studio-catalog')
const widths = [1440, 390]
const themes = ['light', 'dark']

// Render the documented composition. Import only the styles belonging to its
// public components, and drive the real Theme via the requested color scheme.
export function splitExample(source, styles) {
  const ast = parse(source, { sourceType: 'module', plugins: ['jsx','typescript'] })
  const imports = new Set()
  const edits = []
  for (const node of ast.program.body) {
    if (node.type !== 'ImportDeclaration' || node.source.value !== '@steady-ui/studio' || node.importKind === 'type') continue
    for (const spec of node.specifiers) {
      const name = spec.imported?.name
      if (spec.importKind !== 'type' && styles[name]) imports.add(styles[name])
    }
  }
  assert.ok(imports.size && imports.has(styles.Theme), 'Example missing a theme')
  walk(ast, node => {
    if (node.type !== 'JSXOpeningElement' || node.name.name !== 'Theme') return
    const prop = node.attributes.find(attr => attr.name?.name === 'theme')
    const end = node.name.end
    edits.push([prop?.start ?? end, prop?.end ?? end, ' theme={window.sampleTheme}'])
  })
  assert.ok(edits.length)
  for (const [start,end,value] of edits.reverse()) source = source.slice(0,start) + value + source.slice(end)
  const styleImports = [...imports].map(id => "import '@steady-ui/studio" + id.slice(1) + "'").join('\n')
  assert.ok(source.includes("import '@steady-ui/studio/styles.css'"))
  return source.replace("import '@steady-ui/studio/styles.css'", styleImports)
}

async function buildSamples(host, consumer, vite, metadata) {
  const entries = new Map()
  for (const [id, item] of Object.entries(metadata.components)) {
    entries.set(id, item.example)
    item.examples.forEach(({code}, index) => entries.set(id + '-example-' + (index+1), code))
  }
  const write = (file, value) => fs.writeFile(path.join(host, file), value)
  await fs.mkdir(path.join(host, 'samples'), {recursive:true})
  for (const [id, source] of entries) {
    await write('samples/' + id + '.tsx', splitExample(source, metadata.styles))
  }

  // Use one production entry per document. Sharing the browser cache is safe,
  // sharing a document would mask missing CSS whenever samples overlap.
  await write('main.tsx', `import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
const samples = import.meta.glob('./samples/*.tsx')
const root = createRoot(document.getElementById('root'))
const id = location.search.slice(1)
samples['./samples/' + id + '.tsx']().then(({default: View}) => {
  window.mount = theme => {
    window.sampleTheme = theme
    document.documentElement.dataset.theme = theme
    flushSync(() => root.render(<View key={theme + innerWidth}/>))
  }
})`)
  await write('index.html', `<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<style>
@font-face {font-family:Fixture;src:url('/latin.woff2')}
@font-face {font-family:FixtureSC;src:url('/cjk.woff2')}
body {margin:0}
#root {padding:14px}
html[data-theme="dark"] {background:#181818;color-scheme:dark}
#root .cx-theme,body > .cx-theme {--cx-font:Fixture,FixtureSC,sans-serif;--font-mono:Fixture,FixtureSC,monospace}
*,*::before,*::after {animation:none!important;transition:none!important;caret-color:transparent!important}
</style>
<main id="root"></main><script type="module" src="/main.tsx"></script></html>`)
  const config = {root:host,configFile:false,publicDir:false,logLevel:'error',esbuild:{jsx:'automatic'}}
  await vite.build(config)
  for (const [file, source] of Object.entries({
    'latin.woff2':'@fontsource/inter/files/inter-latin-400-normal.woff2',
    'cjk.woff2':'@fontsource/noto-sans-sc/files/noto-sans-sc-chinese-simplified-400-normal.woff2',
    'reference.css':'@steady-ui/studio/styles.css',
  })) await fs.copyFile(consumer.resolve(source), path.join(host, 'dist', file))
  return {ids:[...entries.keys()], config}
}

async function settle(page, full) {
  return page.evaluate(async full => {
    for (const sheet of document.styleSheets) {
      if (sheet.href) sheet.disabled = sheet.href.endsWith('/reference.css') !== full
    }
    const node = document.querySelector('#root .cx-theme')
    if (node?.dataset.theme !== window.sampleTheme) throw Error('Wrong theme')
    document.body.offsetHeight
    await document.fonts.ready
    const height = () => Math.ceil(document.querySelector('#root').getBoundingClientRect().height)
    let last = height(), stable = 0
    for (let frame = 0; frame < 30; frame++) {
      await new Promise(resolve => requestAnimationFrame(resolve))
      const current = height()
      stable = current === last ? stable + 1 : 0
      if (stable === 2) return current
      last = current
    }
    throw Error('Example height is still changing')
  }, full)
}

async function inspect(page, origin, id, out, report, update) {
  await page.goto(origin + '/?' + id)
  await page.waitForFunction(() => typeof window.mount === 'function')
  const reference = await page.addStyleTag({url:origin + '/reference.css'})
  await reference.evaluate(node => {node.sheet.disabled = true})
  for (const width of widths) {
    await page.setViewportSize({width, height:920})
    for (const theme of themes) {
      const key = [id,width,theme].join('-')
      await page.emulateMedia({colorScheme:theme})
      await page.evaluate(theme => window.mount(theme), theme)
      if (id === 'codex-review') {
        await page.locator('diffs-container [data-line]').filter({hasText:'定稿'}).first().waitFor()
      }
      if (id === 'codex-terminal') {
        // xterm loads asynchronously and paints its output after it has mounted.
        await page.locator('.xterm-rows').filter({hasText:/2\s+tests\s+passed/}).first().waitFor()
      }
      const capture = async full => {
        const height = await settle(page, full)
        assert.ok(height > 28, key + ' empty fixture')
        return page.screenshot({fullPage:height > 920, clip:{x:0,y:0,width,height}, animations:'disabled', caret:'hide'})
      }
      const actual = await capture(false)
      const expected = await capture(true)
      await fs.writeFile(path.join(out,key+'.png'), actual)
      const check = async (kind, before) => {
        const result = before.equals(actual) ? {pixels:0} : compareImages(before, actual)
        if (kind === 'full' && result.pixels && !result.error) result.error = result.pixels + ' changed pixels'
        if (result.error) {
          await fs.writeFile(path.join(out, key+'-'+kind+'.png'), before)
          if (result.diff) await fs.writeFile(path.join(out, key+'-'+kind+'-diff.png'),result.diff)
          report.errors.push(key + ' ' + kind + ' ' + result.error)
        }
        return result.pixels
      }
      report.images[key] = { full:await check('full',expected) }
      if (!update) report.images[key].baseline = await check('baseline',await fs.readFile(path.join(baselines,key+'.png')))
    }
  }
}

async function checkCatalog(host, out, report, update) {
  const consumer = createRequire(path.join(host,'package.json'))
  const metadata = consumer('@steady-ui/studio/components.json')
  const vite = await import(pathToFileURL(consumer.resolve('vite')).href)
  const {ids, config} = await buildSamples(host, consumer, vite, metadata)
  const queue = [...ids]
  report.entries = Object.keys(metadata.components).length
  report.examples = queue.length
  report.images = {}
  report.errors = []
  await fs.mkdir(out, {recursive:true})
  const server = await vite.preview({...config, preview:{host:'127.0.0.1',port:0}})
  const origin = 'http://127.0.0.1:' + server.httpServer.address().port
  try {
    const browser = await launchTestBrowser()
    try {
      const context = await browser.newContext({reducedMotion:'reduce',timezoneId:'UTC',locale:'zh-CN'})
      await context.clock.setFixedTime(new Date('2026-02-05T12:00:00Z'))
      async function worker() {
        const page = await context.newPage()
        page.setDefaultTimeout(10000)
        let id
        page.on('pageerror',error => report.errors.push(id + ' ' + error.message))
        while ((id = queue.shift())) {
          try { await inspect(page, origin, id, out, report, update) }
          catch (error) { console.error(id, error.message); report.errors.push(id + ' ' + error.message) }
          if (queue.length && queue.length % 25 === 0) console.log(queue.length + ' remaining, ' + report.errors.length + ' failures')
        }
        await page.close()
      }
      await Promise.all(Array.from({length:4},worker))
    } finally { await browser.close() }
  } finally { await server.close() }
  const files = Object.keys(report.images).sort().map(key => key+'.png')
  assert.deepEqual(report.errors, [], report.errors.join('\n'))
  assert.equal(files.length, report.examples * widths.length * themes.length)
  if (update) {
    assert.equal(report.examples, ids.length)
    await fs.mkdir(baselines,{recursive:true})
    for (const file of files) await fs.copyFile(path.join(out,file), path.join(baselines,file))
  } else {
    assert.deepEqual((await fs.readdir(baselines)).filter(file=>file.endsWith('.png')).sort(),files)
  }
  report.passed = true
  console.log(report.entries + ' components / ' + report.examples + ' examples / ' + files.length + ' screenshots')
}

if (import.meta.main) {
  const pkg = path.resolve(workbench, '../packages/studio')
  const {version} = JSON.parse(await fs.readFile(path.join(pkg,'package.json')))
  const archive = path.join(pkg,'steady-ui-studio-' + version + '.tgz')
  assert(artifactIsCurrent(pkg,archive), 'Pack Studio before checking the catalog')
  const out = path.join(workbench,'parity/studio-catalog')
  const host = await fs.mkdtemp(path.join(tmpdir(),'steady-catalog-'))
  const report = {version,sha256:sha256(await fs.readFile(archive)),passed:false}
  try {
    await fs.mkdir(out, {recursive:true})
    const require = createRequire(import.meta.url)
    const dependencies = Object.fromEntries(['react','react-dom','vite','@fontsource/inter'].map(name=>[name, require(name+'/package.json').version]))
    await fs.copyFile(archive,path.join(host,'studio.tgz'))
    await fs.writeFile(path.join(host,'package.json'),JSON.stringify({private:true,type:'module',dependencies:{
      ...dependencies,'@steady-ui/studio':'file:./studio.tgz','@fontsource/noto-sans-sc':'5.3.2',
    }}))
    execFileSync('npm',['install','--ignore-scripts','--prefer-offline','--no-audit','--no-fund'],{cwd:host,timeout:180000})
    await checkCatalog(host,out,report,process.argv.includes('--update'))
  } finally {
    await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2))
    await fs.rm(host,{recursive:true,force:true})
  }
}
