import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs/promises'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { gzipSync } from 'node:zlib'
import { launchTestBrowser } from './test-browser.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const requireTool = createRequire(import.meta.url)
const readJson = async file => JSON.parse(await fs.readFile(file, 'utf8'))
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const args = process.argv.slice(2)
const checkBrowser = args.includes('--browser')
const pkgDir = path.resolve(root, '../packages/studio')
const { name: packageName, version } = await readJson(path.join(pkgDir, 'package.json'))
const tarball = path.resolve(args.find(arg => !arg.startsWith('--')) ??
  path.join(pkgDir, `${packageName.replace(/^@/, '').replace('/', '-')}-${version}.tgz`))
const archive = await fs.readFile(tarball)
const fixture = await fs.readFile(path.join(root, 'examples/steady-ui-finance/main.tsx'), 'utf8')
const fromRoot = fixture.replace("from '@steady-ui/studio/finance'", "from '@steady-ui/studio'")
  .replace("'@steady-ui/studio/finance/styles.css'", "'@steady-ui/studio/styles.css'")
assert.notEqual(fixture, fromRoot)
assert(!fromRoot.includes('@steady-ui/studio/finance'), 'Only the two public import paths should change')
const host = await fs.mkdtemp(path.join(os.tmpdir(), 'steady-ui-cash-flow-'))
const write = (name, content) => fs.writeFile(path.join(host, name), content)
const run = (command, argv) => execFileSync(command, argv, {cwd: host, timeout: 180_000, stdio: 'inherit'})

function initialAssets(output) {
  const entries = output.filter(file => file.type === 'chunk' && file.isEntry)
  assert.equal(entries.length, 1, 'Expected a single application entry')
  const byName = new Map(output.map(asset => [asset.fileName, asset]))
  const initial = new Set()
  function visit(chunk) {
    if (initial.has(chunk.fileName)) return
    initial.add(chunk.fileName)
    for (const css of chunk.viteMetadata.importedCss) initial.add(css)
    for (const name of chunk.imports) visit(byName.get(name))
  }
  visit(entries[0])
  return initial
}

async function measure(output) {
  const initial = initialAssets(output)
  const result = { js: 0, css: 0, files: [] }
  for (const asset of output.filter(file => /\.(css|js)$/.test(file.fileName))) {
    const bytes = await fs.readFile(path.join(host, 'dist', asset.fileName))
    const gzip = gzipSync(bytes, {level: 6}).length
    const isInitial = initial.has(asset.fileName)
    result.files.push({ name: asset.fileName, initial: isInitial, bytes: bytes.length, gzip })
    if (isInitial) result[path.extname(asset.fileName).slice(1)] += gzip
  }
  assert(result.js > 0 && result.css > 0, 'An entry or stylesheet is missing')
  return result
}

async function inspect(page, url) {
  await page.goto(url)
  const article = page.getByRole('article', {name: '现金流量'})
  const bars = article.locator('svg g[fill] > rect')
  await bars.first().waitFor()
  assert.equal(await bars.count(), 3)
  await page.evaluate(() => document.fonts.ready)
  const screenshot = async () => hash(await article.screenshot({ animations: 'disabled' }))
  const chart = await screenshot()
  const inspector = article.getByRole('slider')
  await inspector.press('Home')
  assert.match(await inspector.getAttribute('aria-valuetext'), /Q1.*经营 5.*投资 -2.*筹资 1/)
  await inspector.press('Escape')
  await article.getByRole('button', {name: '查看数据表'}).click()
  const row = await article.locator('tbody tr').allTextContents()
  assert.deepEqual(row, ['Q15-21'])
  const table = await screenshot()
  await article.getByRole('button', {name: '显示图表'}).click()
  await bars.first().waitFor()
  return { chart, table }
}

let browser
try {
  const devDependencies = Object.fromEntries(['vite', 'typescript', '@types/react', '@types/react-dom']
    .map(name => [name, requireTool(name + '/package.json').version]))
  const dependencies = {'@steady-ui/studio': 'file:./steady-ui.tgz', react: requireTool('react/package.json').version,
    'react-dom': requireTool('react-dom/package.json').version}
  await write('steady-ui.tgz', archive)
  await write('package.json', JSON.stringify({ name: 'cash-flow-only', private: true, type: 'module', dependencies, devDependencies }))
  run('npm', ['install', '--include=dev', '--include=optional', '--prefer-offline', '--ignore-scripts', '--no-audit', '--no-fund'])
  const resolve = createRequire(path.join(host, 'package.json')).resolve
  const vite = await import(pathToFileURL(resolve('vite')).href)
  const ts = resolve('typescript/package.json')
  const compiler = path.join(path.dirname(ts), (await readJson(ts)).bin.tsc)
  const installed = await readJson(path.join(host, 'node_modules/@steady-ui/studio/package.json'))
  await write('tsconfig.json', JSON.stringify({ compilerOptions: {
    module: 'ESNext', moduleResolution: 'Bundler', target: 'ES2022', lib: ['ES2022', 'DOM'],
    jsx: 'react-jsx', noEmit: true, strict: true, skipLibCheck: true, noUncheckedSideEffectImports: true,
  }, files: ['main.tsx'] }))
  await write('index.html', '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>CashFlow</title><div id="app"></div><script type="module" src="./main.tsx"></script></html>')
  const config = { root: host, configFile: false, publicDir: false, logLevel: 'error', build: { sourcemap: false } }
  const report = {
    package: installed.name + '@' + installed.version, tarballSha256: hash(archive), fixtureSha256: hash(fixture),
    react: dependencies.react, reactDom: dependencies['react-dom'], vite: vite.version,
    node: process.version, gzipLevel: 6, unit: 'bytes', builds: {},
  }
  if (checkBrowser) {
    browser = await launchTestBrowser()
  }
  for (const [label, source] of [['root', fromRoot], ['finance', fixture]]) {
    await write('main.tsx', source)
    run(process.execPath, [compiler, '-p', 'tsconfig.json'])
    const bundle = await vite.build(config)
    report.builds[label] = await measure(bundle.output)
    if (browser) {
      const server = await vite.preview({...config, preview: {host: '127.0.0.1', port: 0}})
      const page = await browser.newPage({ viewport: {width: 800, height: 600}, locale: 'zh-CN', deviceScaleFactor: 1, reducedMotion: 'reduce' })
      try {
        const errors = []
        page.on('pageerror', error => errors.push(error.message))
        report.builds[label].render = await inspect(page, 'http://127.0.0.1:' + server.httpServer.address().port)
        assert.deepEqual(errors, [])
      } finally {
        await page.close()
        await server.close()
      }
    }
  }
  if (browser) assert.deepEqual(report.builds.finance.render, report.builds.root.render, 'Chart or table rendering differs')
  const { root: full, finance } = report.builds
  report.saved = {js: full.js - finance.js, css: full.css - finance.css}
  report.saved.total = report.saved.js + report.saved.css
  const filename = path.join(root, 'parity/finance-bundle', new Date().toISOString().replace(/[:.]/g, '-') + '.json')
  await fs.mkdir(path.dirname(filename), { recursive: true })
  await fs.writeFile(filename, JSON.stringify(report, null, 2) + '\n')
  console.table({ root: {js: full.js, css: full.css}, finance: {js: finance.js, css: finance.css}, saved: report.saved })
  console.log(filename)
} finally {
  await browser?.close()
  await fs.rm(host, { recursive: true, force: true })
}
