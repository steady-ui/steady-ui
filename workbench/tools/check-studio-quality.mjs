import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { gzipSync } from 'node:zlib'
import { pathToFileURL } from 'node:url'
import { tmpdir } from 'node:os'
import fs from 'node:fs/promises'
import path from 'node:path'
import { firefox, webkit } from 'playwright'
import { launchTestBrowser } from './test-browser.mjs'
import { sha256, workbench } from './source-utils.mjs'
import { artifactIsCurrent } from './package-artifact.mjs'
import { checkWorkflows, checkLazyView } from './studio-workflow-checks.mjs'
import { checkStudioSource } from './studio-assist.mjs'
import { inspectSamples, saveBaselines } from './studio-visuals.mjs'
import { checkLocales, checkPacks } from './studio-locales.mjs'

const require = createRequire(import.meta.url)
const pkg = path.resolve(workbench, '../packages/studio')
const { version } = JSON.parse(await fs.readFile(path.join(pkg, 'package.json')))
const archive = path.join(pkg, 'steady-ui-studio-' + version + '.tgz')
assert(artifactIsCurrent(pkg, archive), 'Pack Studio before measuring the release')
const host = await fs.mkdtemp(path.join(tmpdir(), 'steady-studio-quality-'))
const out = path.join(workbench, 'parity/studio-quality')
const write = (name, source) => fs.writeFile(path.join(host, name), source)
const update = process.argv.includes('--update-visuals')
const results = { version, archiveBytes:(await fs.stat(archive)).size, sha256: sha256(await fs.readFile(archive)), size: {}, browsers: [], visuals: {}, passed:false }
const probes = {
  native: ['', '<button>保存</button>'],
  icon: ['IconButton', '<IconButton label="Search" icon={<SearchIcon size={16} />} />', 'button'],
  button: ['Button', '<Button>保存</Button>'],
  diff: ['DiffView, parsePatch', '{location.hash && <DiffView fileDiff={parsePatch(location.hash.slice(1))[0].metadata} />}', ''],
  single: ['Button', '<Button>保存</Button>', '', ['Button']],
  cssOnly: ['Button', '<Button>保存</Button>', '', ['Button.css']],
  grid: ['Button', '<Button>保存</Button>', '', ['DataGrid']],
  combined: ['Button', '<Button>保存</Button>', '', ['DataGrid', 'Button', 'SteadyButton']],
  root: ['Button', '<Button>保存</Button>'],
  core: ['Button', '<Button>保存</Button>'],
  charts: ['RadialBarChart', '<RadialBarChart data={[{label:"复核",value:4}]} />'],
  agent: ['AgentWebSearch', '<AgentWebSearch entries={[{id:"1",type:"query",label:"测试"}]} />'],
  activity: ['AgentActivityTimeline', '<AgentActivityTimeline blocks={[]} />', ''],
  chat: ['AgentChat', '<AgentChat messages={[]} value="" onChange={()=>{}} onSubmit={()=>{}} />', 'agent'],
  navigation: ['AgentMessageNav', '<AgentMessageNav messages={[]} onNavigate={()=>{}} />', 'agent'],
  editor: ['ComposerEditor', '<ComposerEditor value="" onChange={() => {}} />'],
}

async function measure(vite, config) {
  for (const [key, [name, jsx, entry = key, styles]] of Object.entries(probes)) {
    const base = '@steady-ui/studio' + (!entry || entry === 'root' ? '' : '/' + entry)
    const additional = key === 'icon' ? 'import { SearchIcon } from "@steady-ui/studio/icons/common";' : ''
    const sheets = styles ? styles.map(id => '@steady-ui/studio/styles/' + id) : [base + '/styles.css']
    const imports = name ? additional + 'import { Theme, ' + name + ' } from "' + base + '";' +
      sheets.map(sheet => 'import "' + sheet + '";').join('') : ''
    await write('main.tsx', imports + 'import {createRoot} from "react-dom/client";createRoot(document.getElementById("root")).render(' +
      (name ? '<Theme>' + jsx + '</Theme>' : jsx) + ')')
    const { output } = await vite.build({ ...config, build: { write: false } })
    const files = new Map(output.map(asset => [asset.fileName, asset]))
    const seen = new Set()
    const sizes = { js: 0, css: 0 }
    function visit(asset) {
      if (seen.has(asset)) return
      seen.add(asset)
      for (const [id, mod] of Object.entries(asset.modules ?? {})) {
        if (!mod.renderedLength) continue
        assert.ok(!id.endsWith('/dist/locales.js'), key + ' pulls in optional dictionaries')
        if (key === 'icon' && id.endsWith('/common-icons.js')) {
          assert.ok(mod.renderedLength < 4000, 'Unused common icons survived tree shaking')
        }
        assert.ok(!id.endsWith('/tokens/icon-registry.js') && !id.endsWith('/generated/icons.generated.json'), key + ' eagerly loads the full icon registry')
        if (['navigation','activity','chat','diff'].includes(key)) {
          assert.ok(!id.endsWith('/blocks/diff-renderer.js') && !id.endsWith('/components/FileDiff.js') && !id.includes('code-themes.generated'), key + ' eagerly loads ' + id)
        }
        if (['navigation','activity','chat'].includes(key)) {
          assert.ok(!id.endsWith('/blocks/diff-view.js'), key + ' eagerly loads the diff renderer')
        }
      }
      sizes[asset.fileName.endsWith('.css') ? 'css' : 'js'] += gzipSync(asset.code ?? asset.source).length
      for (const file of [...asset.imports ?? [], ...asset.viteMetadata?.importedCss ?? []]) visit(files.get(file))
    }
    visit(output.find(a => a.isEntry))
    results.size[key] = sizes
  }
  console.table(results.size)
  const { single, cssOnly, grid, combined, root } = results.size
  assert.ok(single.css > 0 && single.css < root.css * .45)
  assert.equal(single.css, cssOnly.css)
  assert.ok(grid.css > single.css && grid.css < root.css * .65)
  assert.equal(combined.css, grid.css, 'Common component styles must be deduplicated')
}

async function exercise(browser, name, origin) {
  try {
    for (const width of [1440, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 920 }, reducedMotion: 'reduce' })
      // Serve exactly the built pages and chunks without relying on a system proxy or browser cache.
      await page.route(origin + '/**', async route => {
        const pathname = new URL(route.request().url()).pathname
        if (!/^\/(?:assets\/)?[\w.-]+\.(?:html|css|js|svg|woff2?)$/.test(pathname)) {
          return route.fulfill({ status: 404 })
        }
        return route.fulfill({ path: path.join(host, 'dist', pathname) })
      })
      page.setDefaultTimeout(10000)
      const errors = []
      page.on('pageerror', error => { console.error(name, width, error.message); errors.push(error.message) })
      for (const colorScheme of ['light', 'dark']) {
        await page.emulateMedia({ colorScheme })
        await page.goto(origin + '/root.html?theme=' + colorScheme)
        await page.locator('[data-theme="' + colorScheme + '"]').first().waitFor()
        const capture = () => page.locator('main').screenshot({ animations: 'disabled' })
        const root = await capture()
        const prefix = [name, width, colorScheme].join('-')
        await fs.writeFile(path.join(out, prefix + '.png'), root)
        await page.goto(origin + '/core.html?theme=' + colorScheme)
        await page.locator('main button').first().waitFor()
        const core = await capture()
        if (sha256(root) !== sha256(core)) await fs.writeFile(path.join(out, prefix + '-core.png'), core)
        assert.equal(sha256(root), sha256(core), prefix + ' root/core visual mismatch')
        const values = await page.locator('form').evaluate(node => Object.fromEntries(new FormData(node)))
        assert.deepEqual(values, { title: '研究', archived: 'yes', period: 'week', channel: 'web' })
        if (name === 'chromium') {
          await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
          const violations = await page.evaluate(async () => (await window.axe.run(document)).violations.map(v => [v.id, v.nodes.map(n => n.target)]))
          assert.deepEqual(violations, [], 'Accessibility violations ' + JSON.stringify(violations))
        }
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
      }
      for (const [sample, selector] of Object.entries({charts: 'svg', editor: '[contenteditable="true"]', agent: '.cx-web-search'})) {
        await page.goto(origin + '/' + sample + '.html')
        await page.locator('main ' + selector).first().waitFor()
      }
      await page.goto(origin + '/button.html')
      const find = page.getByRole('button', {name:'Search', exact:true})
      await find.waitFor()
      assert.deepEqual(await find.locator('svg').evaluate(el => {
        const rect = el.getBoundingClientRect()
        return [rect.width, rect.height]
      }), [16,16])
      await checkLazyView(page, origin, results.diffRenderer)
      await checkWorkflows(page, origin, out, name, width)
      await inspectSamples(page, origin, out, width, name, results.visuals, update, require.resolve('axe-core/axe.min.js'))
      await checkLocales(page, origin, name, width)
      await checkPacks(page, origin)
      assert.deepEqual(errors, [])
      await page.close()
    }
    results.browsers.push(name)
    console.log(name + ' passed')
  } finally { await browser.close() }
}

try {
  await fs.mkdir(out, { recursive: true })
  await fs.copyFile(archive, path.join(host, 'studio.tgz'))
  const versionOf = name => require(name + '/package.json').version
  await write('package.json', JSON.stringify({ private: true, type: 'module', dependencies: {
    '@steady-ui/studio': 'file:./studio.tgz', react: versionOf('react'), 'react-dom': versionOf('react-dom'), vite: versionOf('vite'),
    '@fontsource/inter': versionOf('@fontsource/inter'), '@types/react': versionOf('@types/react'),
  } }))
  execFileSync('npm', ['install', '--ignore-scripts', '--prefer-offline', '--no-audit', '--no-fund'], { cwd: host, timeout: 180000 })
  const consumer = createRequire(path.join(host, 'package.json'))
  const vite = await import(pathToFileURL(consumer.resolve('vite')).href)
  const config = { root: host, configFile: false, publicDir: false, logLevel: 'error', esbuild: { jsx: 'automatic' } }
  const metadata = consumer('@steady-ui/studio/components.json')
  assert.equal(metadata.version, version)
  const labels = consumer('@steady-ui/studio/labels.json')
  assert.ok(labels['Task description'].includes('任务内容'))
  const localeModule = path.join(host,'locales.mjs')
  await fs.writeFile(localeModule, "export * from '@steady-ui/studio/locales'")
  const {enUS, zhCN, jaJP, defineLocale} = await import(pathToFileURL(localeModule).href)
  for (const pack of [enUS, zhCN, jaJP]) {
    assert.deepEqual(Object.keys(pack.messages).sort(), metadata.components['codex-provider'].props.messages.keys)
    defineLocale(pack)
  }
  assert.throws(() => defineLocale({locale:'fr', messages:{pageNumber:'Page {count}'}}), /placeholders/)
  assert.throws(() => defineLocale({locale:'fr', labels:{'Remove {name}':'Retirer'}}), /placeholders/)
  assert.throws(() => defineLocale({locale:'bad_locale'}), RangeError)
  results.locales = {keys:Object.keys(jaJP.messages).length, labels:Object.keys(labels).length}
  const definitions = Object.values(metadata.components)
  assert.ok(definitions.every(item => metadata.styles[item.name] === item.style && item.style === './styles/'+item.name))
  assert.ok(definitions.every(component => component.avoidWhen && component.alternatives.length && component.recommendedWith.length))
  assert.equal(definitions.find(c=>c.name==='DataGrid').props.height.defaultValue, 380)
  assert.ok(definitions.some(c=>c.name==='StrategyConfigEditor' && c.props.onSave.required))
  results.guidance = {
    entries: definitions.length, recipes: metadata.recipes.length,
    defaults: definitions.flatMap(c=>Object.values(c.props)).filter(p=>'defaultValue' in p || 'defaultExpression' in p).length,
  }
  results.snippets = 0
  for (const [id, { example, examples }] of Object.entries(metadata.components)) {
    for (const source of [example, ...examples.map(item => item.code)]) {
      const issues = checkStudioSource(source, metadata.modules, metadata.styles)
      assert.deepEqual(issues, [], id + ' violates Studio guidance ' + issues.join(', '))
      results.snippets++
    }
  }
  console.log(results.snippets + ' Studio JSX examples checked')
  await write('index.html', '<!doctype html><html lang="zh-CN"><head><title>Studio</title><meta charset="utf-8"></head><body style="margin:0"><main id="root"></main><script type="module" src="/main.tsx"></script></body></html>')
  await measure(vite, config)
  await fs.mkdir(path.join(host, 'examples'))
  await fs.copyFile(path.join(workbench,'quality/studio-fixture.tsx'),path.join(host,'examples/studio.tsx'))
  await fs.copyFile(path.join(workbench,'quality/studio-lazy.tsx'),path.join(host,'examples/lazy.tsx'))
  await fs.copyFile(path.join(workbench,'quality/studio-packs.tsx'),path.join(host,'examples/packs.tsx'))
  await fs.copyFile(path.join(workbench,'quality/studio-locales.tsx'),path.join(host,'examples/locales.tsx'))
  execFileSync(process.execPath,[require.resolve('typescript-api/bin/tsc'), '--noEmit','--strict','--skipLibCheck',
    '--target','ES2022','--module','ESNext','--moduleResolution','Bundler','--jsx','react-jsx','examples/studio.tsx','examples/packs.tsx','examples/locales.tsx','examples/lazy.tsx'
  ],{cwd:host,stdio:'inherit'})
  await write('examples/button.tsx', `import { Theme, IconButton } from '@steady-ui/studio/button'
import { SearchIcon } from '@steady-ui/studio/icons/common'
import '@steady-ui/studio/button/styles.css'
export default function Example() {
  return <Theme><IconButton label="Search" icon={<SearchIcon size={16}/>} /></Theme>
}`)
  for (const name of ['root', 'core']) {
    const base = '@steady-ui/studio' + (name === 'core' ? '/core' : '')
    await write('examples/' + name + '.tsx', `import { Provider, Button, Input, Checkbox, Select, RadioGroup } from '${base}'
import '${base}/styles.css'
export default function Fixture(){
  return <Provider theme={new URLSearchParams(location.search).get('theme')} windowType="browser"
    style={{maxWidth:520, padding:16, background:'var(--cx-card-surface)'}}>
    <h1>订阅设置</h1>
    <form aria-label="订阅" style={{display:'grid',gap:12}}>
      <Input name="title" label="名称" defaultValue="研究"/>
      <Select label="周期" name="period" options={[{value:'week',label:'每周'}]} value="week" onChange={()=>{}}/>
      <Checkbox name="archived" value="yes" checked label="包含归档" onChange={()=>{}}/>
      <RadioGroup name="channel" label="渠道" options={[{value:'web',label:'网页'}]} value="web" onChange={()=>{}}/>
      <Button>保存</Button>
    </form>
  </Provider>
}`)
  }
  for (const key of ['agent','editor','charts']) {
    const [name, jsx] = probes[key]
    await write('examples/' + key + '.tsx', `import { Theme, ${name} } from '@steady-ui/studio/${key}'
import '@steady-ui/studio/${key}/styles.css'
export default function Preview() { return <Theme>${jsx}</Theme> }`)
  }
  await write('examples/scope.tsx', `import { Provider, Button, Drawer, Switch, Wizard } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'
export default function Scope() {
  return <Provider locale="en-US" density="compact" motion="reduced" portalContainer={document.getElementById('portal')}>
    <form><Switch name="alerts" label="Alerts" value="yes" checked onChange={()=>{}} /></form>
    <Drawer title="Details" trigger={<Button>Open</Button>}>Details</Drawer>
    <div style={{height:'95vh'}} />
    <Wizard label="Create" steps={[
      {id:'a',label:'Draft',content:<div style={{height:'125vh'}}>Start</div>},
      {id:'b',label:'Confirm',content:<p>Ready</p>}
    ]} onFinish={()=>{}}/>
  </Provider>
}`)
  for (const [id, component] of Object.entries(metadata.components)) {
    if (component.example.includes('export default function Preview()')) await write('examples/' + id.slice(6) + '.tsx', component.example)
  }
  // Separate documents exercise each stylesheet independently and wait for static imports on navigation.
  const html = await fs.readFile(path.join(host, 'index.html'), 'utf8')
  const input = []
  for (const filename of await fs.readdir(path.join(host, 'examples'))) {
    const sample = path.basename(filename, '.tsx')
    await write(sample + '.html', html.replace('/main.tsx', '/' + filename))
    await write(filename, `import {createRoot} from 'react-dom/client'
import View from './examples/${filename}'
document.body.appendChild(document.createElement('div')).id='portal'
createRoot(document.getElementById('root')).render(<View/>)`)
    input.push(path.join(host, sample + '.html'))
  }
  const { output } = await vite.build({ ...config, build: { rollupOptions: { input } } })
  const renderer = output.find(chunk => Object.keys(chunk.modules ?? {}).some(id => id.endsWith('/blocks/diff-renderer.js')))
  assert.ok(renderer, 'Missing diff renderer')
  results.diffRenderer = renderer.fileName
  const origin = 'https://studio.test'
  await exercise(await launchTestBrowser(), 'chromium', origin)
  if (process.argv.includes('--cross-browser') || process.env.STUDIO_CROSS_BROWSER === '1') {
    for (const engine of [firefox, webkit]) await exercise(await engine.launch(), engine.name(), origin)
  }
  assert.ok(results.archiveBytes < 3 * 1024 * 1024, 'Studio archive exceeded 3 MiB')
  const limits = { icon: 140, button: 135, diff: 218, navigation: 195, activity: 260, chat: 430, core: 172, charts: 185, agent: 270, editor: 320, root: 240 }
  for (const [name, limit] of Object.entries(limits)) {
    const { js, css } = results.size[name]
    assert.ok(js + css <= limit * 1024, name + ' exceeds ' + limit + ' KiB gzip')
  }
  assert.ok(results.size.button.css < results.size.core.css)
  assert.ok(results.size.core.css < results.size.root.css * .65)
  if (update) await saveBaselines(out, results.visuals)
  results.passed = true
} finally {
  await fs.writeFile(path.join(out, 'result.json'), JSON.stringify(results, null, 2))
  await fs.rm(host, { recursive: true, force: true })
}
