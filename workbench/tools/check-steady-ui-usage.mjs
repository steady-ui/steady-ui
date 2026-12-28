import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs/promises'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parse } from '@babel/parser'
import { steadyCatalog } from './studio-catalog.mjs'
import { checkInstalledManifest } from './package-artifact.mjs'
import { launchTestBrowser } from './test-browser.mjs'
import { checkInteractions } from './check-steady-interactions.mjs'

async function checkBusinessTable(page, width) {
  const table = page.getByRole('table', { name: '策略清单' })
  const region = page.getByRole('region', { name: '策略清单' })
  const all = table.getByRole('checkbox', { name: '选择当前页全部行' })
  const first = table.getByRole('checkbox', { name: '选择 策略 00001' })
  const rows = table.locator('tr[data-row-index]')
  assert.deepEqual(await rows.evaluateAll(items => [...new Set(items.map(row => row.offsetHeight))]), [32])
  await first.press('Space')
  assert.equal(await all.getAttribute('aria-checked'), 'mixed')
  assert.equal(await page.locator('output').textContent(), '当前记录 无')
  await page.getByRole('button', { name: '下一页' }).click()
  assert.equal(await all.getAttribute('aria-checked'), 'false')
  await all.press('Space')
  assert.equal(await all.getAttribute('aria-checked'), 'true')
  assert.equal(await page.locator('.cx-action-bar-count').innerText(), '13')
  await all.press('Space')
  assert.equal(await page.locator('.cx-action-bar-count').innerText(), '1')
  await page.getByRole('button', { name: '上一页' }).click()
  assert.equal(await first.getAttribute('aria-checked'), 'true')
  await page.getByRole('button', { name: '批量标记' }).click()
  const actions = page.getByRole('button', { name: '操作 策略 00001' })
  await actions.press('Enter')
  await page.getByRole('menuitem', { name: '已标记' }).waitFor()
  await page.keyboard.press('Escape')
  await actions.and(page.locator(':focus')).waitFor()
  if (width === 390) {
    await region.evaluate(el => { el.scrollLeft = 0 })
    const pinned = await first.boundingBox()
    await region.evaluate(el => { el.scrollLeft = el.scrollWidth })
    assert.ok(await region.evaluate(el => el.scrollLeft > 0))
    assert.equal((await first.boundingBox()).x, pinned.x)
  }
  const trigger = page.getByRole('button', { name: '筛选', exact: true })
  const drawer = page.getByRole('dialog', { name: '筛选策略' })
  await trigger.press('Enter')
  assert.equal(await drawer.getAttribute('data-theme'), await page.locator('#root .cx-theme').first().getAttribute('data-theme'))
  assert.ok(await drawer.getAttribute('aria-describedby'))
  const etf = drawer.getByRole('checkbox', { name: '仅 ETF' })
  await etf.press('Space')
  await drawer.getByRole('button', { name: '取消' }).press('Enter')
  await trigger.and(page.locator(':focus')).waitFor()
  await trigger.press('Enter')
  assert.equal(await etf.getAttribute('aria-checked'), 'false')
  await etf.press('Space')
  await drawer.getByRole('button', { name: '应用' }).press('Enter')
  await page.getByText('共 20 条').waitFor()
  await trigger.and(page.locator(':focus')).waitFor()
  await trigger.press('Enter')
  await drawer.getByRole('button', { name: '重置' }).press('Enter')
  await drawer.getByRole('button', { name: '应用' }).press('Enter')
  await page.getByText('共 60 条').waitFor()
}

async function checkEnhancedCharts(page) {
  const plot = page.getByRole('slider', { name: '分渠道净增查值' })
  assert.equal(await plot.locator('svg').getAttribute('height'), '200')
  const areas = await plot.locator('path[fill^="url("]').evaluateAll(paths => paths.map(path => path.getAttribute('d')))
  assert.equal(areas.length, 3, 'the missing observation breaks the second band')
  for (const area of areas) assert.match(area, /M.+C.+L.+C.+Z$/, 'both band boundaries use cubic curves')
  const points = areas.map(path => path.match(/[ML](-?[\d.]+),(-?[\d.]+)/g))
  assert.ok(Number(points[1][0].split(',')[1]) < Number(points[0][0].split(',')[1]), 'positive area stacks upward')
  assert.ok(Number(points[2][0].split(',')[1]) > Number(points[2][1].split(',')[1]), 'negative area stacks downward')
  assert.equal(await plot.locator('path[d*=" H"][d*=" V"]').count(), 1)
  assert.equal(await plot.locator('circle[r="3"]').count(), 14)
  const radial = page.getByRole('figure', { name: '目标达成' })
  const rings = radial.locator('path[data-radial-bar]')
  assert.deepEqual(await rings.evaluateAll(paths => paths.map(path => path.getAttribute('stroke-dasharray'))), ['0.75 1', '0.5 1'])
  assert.deepEqual(await radial.getByRole('cell').allTextContents(), ['12项', '16项', '6项', '8项'])
  const radialRow = radial.getByRole('row').nth(1)
  await radialRow.focus()
  assert.equal(await rings.first().locator('..').getAttribute('data-active'), 'true')
  await radial.getByRole('img', { name: '完成 6项' }).focus()
  assert.equal(await radial.getByRole('row').nth(2).getAttribute('data-active'), 'true')
  const donut = page.getByRole('group', { name: '来源占比' })
  const sector = donut.getByRole('button', { name: /注册/ })
  await sector.press('Enter')
  assert.equal(await sector.getAttribute('aria-pressed'), 'true')
  assert.equal(await donut.locator('.cx-sector-center').textContent(), '40 人')
  await sector.press('Escape')
  assert.equal(await donut.locator('.cx-sector-center').textContent(), '130 人')
  const donutRow = page.getByRole('table', { name: '来源占比明细' }).getByRole('button', { name: '访问' })
  await page.mouse.move(0, 0)
  await donutRow.hover()
  await donut.locator('.cx-sector-center').filter({ hasText: '80 人' }).waitFor()
  await page.getByRole('table', { name: '来源占比明细' }).getByRole('button', { name: '完成' }).focus()
  await donut.locator('.cx-sector-center').filter({ hasText: '10 人' }).waitFor()
  const progress = page.getByRole('progressbar', { name: '存储占用' })
  assert.equal(await progress.getAttribute('aria-valuenow'), '60')
  assert.equal(await progress.locator('path[stroke-linecap="round"]').count(), 2)
  const funnel = page.getByRole('table', { name: '注册转化' })
  assert.deepEqual(await funnel.getByRole('row').last().getByRole('cell').allTextContents(), ['10', '25%', '12.5%'])
  const stage = funnel.getByRole('button', { name: '完成' })
  await stage.press('Space')
  assert.equal(await stage.getAttribute('aria-pressed'), 'true')
  await stage.press('Space')
  assert.equal(await stage.getAttribute('aria-pressed'), 'false')
}

async function checkSegmentedGoals(page) {
  const chart = page.getByRole('figure', { name: '睡眠评分' })
  const reading = chart.locator('.cx-goal-reading')
  const arcs = chart.getByRole('group', { name: '睡眠评分分段目标' }).getByRole('button')
  const details = chart.getByRole('table', { name: '睡眠评分明细' })
  const row = details.getByRole('button', { name: '深度睡眠' })
  assert.equal(await reading.textContent(), '合计65 / 100')
  const lengths = await arcs.locator('.cx-radial-track').evaluateAll(paths => paths.map(path => path.getTotalLength()))
  assert.equal(lengths.length, 3)
  const sweep = lengths.reduce((a, b) => a + b)
  lengths.forEach((length, i) => assert.ok(Math.abs(length / sweep - [.4, .35, .25][i]) < .001))
  assert.deepEqual(await arcs.locator('[data-radial-bar]').evaluateAll(paths =>
    paths.map(p => Number(p.getAttribute('stroke-dasharray').split(' ')[0]))), [.75, 20 / 35, .6])
  const point = await arcs.first().locator('.cx-radial-track').evaluate(path => {
    const screen = path.getPointAtLength(path.getTotalLength() * .9).matrixTransform(path.getScreenCTM())
    return [screen.x, screen.y]
  })
  await page.mouse.click(...point)
  const first = details.getByRole('button', { name: '睡眠时长' })
  assert.equal(await first.getAttribute('aria-pressed'), 'true', 'the unfilled part of a target is clickable')
  await first.click()
  await row.hover()
  assert.equal(await reading.textContent(), '深度睡眠20 / 35')
  assert.equal(await arcs.nth(1).getAttribute('data-active'), 'true')
  await row.click()
  await page.mouse.move(0, 0)
  assert.equal(await arcs.nth(1).getAttribute('aria-pressed'), 'true')
  await arcs.last().press('Enter')
  assert.equal(await reading.textContent(), '睡眠质量15 / 25')
  assert.equal(await details.getByRole('button', { name: '睡眠质量' }).getAttribute('aria-pressed'), 'true')
  await arcs.last().press('Space')
  assert.equal(await reading.textContent(), '合计65 / 100')
  await arcs.first().press('Enter')
  await arcs.first().press('Escape')
  assert.equal(await reading.textContent(), '合计65 / 100')
}

async function checkDailyGoals(page) {
  const grid = page.getByRole('grid', { name: '每日复核目标 · 2028 年 2 月' })
  const day = date => page.locator('button[data-day="' + date + '"]')
  const detail = page.locator('.cx-goal-detail')
  const scroll = page.locator('.cx-goal-months')
  await page.mouse.move(0, 0)
  assert.equal(await page.getByRole('grid').count(), 3)
  assert.equal(await grid.getByRole('columnheader').first().textContent(), '一')
  assert.equal(await page.locator('.cx-goal-header span').textContent(), '达标 38 / 83 天')
  assert.equal(await detail.textContent(), '2028-02-016 项 / 8 项75%')
  const zero = day('2028-02-02')
  assert.equal(await zero.locator('circle').count(), 1)
  assert.equal(await day('2028-02-03').count(), 0)
  await zero.press('Enter')
  assert.equal(await zero.getAttribute('aria-pressed'), 'true')
  assert.equal(await detail.locator('strong').textContent(), '0%')
  await zero.press('ArrowRight')
  const exceeded = day('2028-02-04')
  await exceeded.and(page.locator(':focus')).waitFor()
  assert.equal(await exceeded.locator('circle').last().getAttribute('stroke-dasharray'), '1 1')
  assert.equal(await detail.textContent(), '2028-02-0412 项 / 10 项120%')
  await exceeded.click()
  await page.mouse.move(0, 0)
  assert.equal(await exceeded.getAttribute('aria-pressed'), 'true')
  await day('2028-02-29').press('ArrowRight')
  await day('2028-03-01').and(page.locator(':focus')).waitFor()
  await day('2028-03-01').press('Space')
  assert.equal(await day('2028-03-01').getAttribute('aria-pressed'), 'true')
  await day('2028-03-01').press('ArrowLeft')
  await day('2028-02-29').and(page.locator(':focus')).waitFor()
  const outerY = await page.evaluate(() => scrollY)
  await scroll.evaluate(node => { node.scrollTop = node.scrollHeight })
  assert.ok(await scroll.evaluate(node => node.scrollTop > 0))
  await day('2028-04-30').click()
  assert.equal(await day('2028-04-30').getAttribute('aria-pressed'), 'true')
  assert.equal(await page.evaluate(() => scrollY), outerY)
  await page.mouse.move(0, 0)
  await scroll.evaluate(node => { node.scrollTop = 0 })
  await day('2028-02-01').click()
  await page.mouse.move(0, 0)
}

async function checkResponsiveExamples(page, id) {
  const check = {
    'codex-data-table-example-1': checkBusinessTable,
    'codex-series-chart-example-1': checkEnhancedCharts,
    'codex-radial-bar-chart-example-2': checkSegmentedGoals,
    'codex-calendar-heatmap-example-3': checkDailyGoals,
  }[id]
  if (!check) return
  const viewport = page.viewportSize()
  page.setDefaultTimeout(6500)
  try {
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 })
      for (const colorScheme of ['light', 'dark']) {
        await page.emulateMedia({ colorScheme })
        await page.mouse.move(0, 0)
        await page.reload()
        await page.locator(`#root .cx-theme[data-theme="${colorScheme}"]`).first().waitFor()
        await check(page, width)
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
        await page.screenshot({ path: path.join(root, 'parity/steady-ui-usage', `${id}-${width}-${colorScheme}.png`), animations: 'disabled', fullPage: true })
      }
    }
  } finally {
    await page.emulateMedia({ colorScheme: null })
    await page.setViewportSize(viewport)
    page.setDefaultTimeout(30000)
  }
}

async function checkPhaseTwoToFour(page, id) {
  const interactiveIds = new Set([
    'codex-meter',
    'codex-tree-view',
    'codex-notification-center',
    'codex-agent-web-search',
    'codex-agent-limits-card',
    'codex-data-grid',
    'codex-kanban-board',
    'codex-event-calendar',
    'codex-carousel',
    'codex-media-gallery',
  ])
  if (!interactiveIds.has(id)) return

  if (id === 'codex-meter') {
    const disk = page.getByRole('meter', { name: '磁盘缓存占用' })
    assert.equal(await disk.getAttribute('aria-valuenow'), '72')
    assert.equal(await disk.getAttribute('aria-valuemax'), '100')
    const ctx = page.getByRole('meter', { name: '上下文分布' })
    assert.equal(await ctx.locator('.cx-meter-segment').count(), 3)
  }

  if (id === 'codex-tree-view') {
    const tree = page.getByRole('treegrid', { name: '研究目录树' })
    await tree.waitFor()
    await page.getByRole('button', { name: '新建' }).click()
    assert.match(await page.locator('[data-tree-selected]').innerText(), /semi.*已点击新建/)
    const notesRow = tree.getByRole('row', { name: /会议纪要/ })
    await notesRow.click()
    assert.match(await page.locator('[data-tree-selected]').innerText(), /notes/)
  }

  if (id === 'codex-notification-center') {
    await page.getByLabel('2 条未读').waitFor()
    await page.getByRole('button', { name: '查看评审' }).click()
    assert.equal(await page.locator('[data-notification-action]').innerText(), 'n1:open')
    await page.getByLabel('1 条未读').waitFor()
    await page.getByRole('button', { name: '全部已读' }).click()
    assert.equal(await page.getByRole('button', { name: '全部已读' }).isDisabled(), true)
  }

  if (id === 'codex-agent-web-search') {
    await page.getByText('2 个来源').first().waitFor()
    const links = page.locator('.cx-web-source-link')
    assert.ok(await links.count() >= 2)
    assert.equal(await links.first().getAttribute('rel'), 'noreferrer noopener')
  }

  if (id === 'codex-agent-limits-card') {
    await page.getByText(/79\.4K \/ 200K/).waitFor()
    await page.getByText('按需技能（延迟载入）').waitFor()
    await page.getByRole('button', { name: /工具定义/ }).click()
    await page.getByText('代码检索').waitFor()
    assert.equal(await page.getByRole('meter').count(), 3)
  }

  if (id === 'codex-data-grid') {
    const grid = page.getByRole('grid', { name: '季度研发预算网格' })
    const cell = grid.locator('[data-grid-row="b1"][data-grid-col="budget"]')
    // Queue selection and edit in a single frame. A late focus must not commit the draft.
    await cell.evaluate(async element => {
      element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
      element.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))
      element.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    })
    assert.ok(await cell.locator('input').and(page.locator(':focus')).count(), 'Editor retained focus after double click')
    await cell.locator('input').press('Escape')
    await cell.click()
    assert.equal(await page.locator('[data-grid-coord]').innerText(), 'D1')
    await cell.press('Shift+ArrowDown')
    assert.equal(await page.locator('[data-grid-coord]').innerText(), 'D1:D2')
    assert.match(await page.locator('.cx-data-grid-statusbar').innerText(), /求和 168,000/)
    await cell.dblclick()
    const editor = grid.getByRole('textbox', { name: '编辑 预算 (元)' })
    await editor.fill('-5')
    await editor.press('Enter')
    await page.getByRole('alert').getByText(/不能小于 0/).waitFor()
    await editor.fill('50000')
    await editor.press('Enter')
    assert.match(await cell.innerText(), /¥50,000/)
    await page.getByRole('button', { name: '撤销' }).click()
    assert.match(await cell.innerText(), /¥48,000/)
    await page.getByRole('button', { name: '重做' }).click()
    assert.match(await cell.innerText(), /¥50,000/)
    await grid.getByRole('checkbox', { name: '选择第 1 行' }).click()
    await page.getByText('已选 1 行').waitFor()
    await page.getByRole('button', { name: '取消选择' }).click()
  }

  if (id === 'codex-kanban-board') {
    await page.getByRole('button', { name: /补充 DataGrid 粘贴校验/ }).click()
    assert.equal(await page.locator('[data-kanban-opened]').innerText(), 'STU-104')
    await page.getByRole('button', { name: '移动 STU-104' }).click()
    await page.getByRole('menuitem', { name: '移至「进行中」' }).click()
    const doing = page.locator('.cx-kanban-lane[aria-label="进行中"]')
    await doing.getByText('STU-104').waitFor()
  }

  if (id === 'codex-event-calendar') {
    await page.getByText('2026年12月').waitFor()
    await page.getByRole('button', { name: /其余 1 项事件/ }).click()
    await page.getByRole('button', { name: /打包消费者校验/ }).click()
    const back = page.getByRole('button', { name: '返回当日议程' })
    await back.waitFor()
    await back.click()
    await page.keyboard.press('Escape')
  }

  if (id === 'codex-carousel') {
    const dots = page.getByRole('tab')
    assert.equal(await dots.count(), 3)
    await dots.nth(1).click()
    assert.equal(await dots.nth(1).getAttribute('aria-selected'), 'true')
  }

  if (id === 'codex-media-gallery') {
    await page.getByText('1 / 2').waitFor()
    await page.getByRole('button', { name: '因子暴露热图' }).click()
    await page.getByText('2 / 2').waitFor()
    await page.getByRole('button', { name: '全屏预览' }).click()
    await page.getByRole('dialog').waitFor()
    await page.keyboard.press('Escape')
    await page.getByRole('dialog').waitFor({ state: 'hidden' })
  }

  // Verify responsive narrow-screen zero overflow and dark mode screenshots on key new components.
  const shotIds = new Set(['codex-data-grid', 'codex-notification-center', 'codex-kanban-board', 'codex-event-calendar', 'codex-agent-limits-card'])
  const viewport = page.viewportSize()
  try {
    await page.setViewportSize({ width: 390, height: 900 })
    if (shotIds.has(id)) {
      await page.emulateMedia({ colorScheme: 'dark' })
      await page.reload()
      await page.locator('#root .cx-theme[data-theme="dark"]').first().waitFor()
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 390), `${id} overflows at 390px dark`)
      await page.screenshot({ path: path.join(root, 'parity/steady-ui-usage', `${id}-390-dark.png`), animations: 'disabled', fullPage: true })
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.emulateMedia({ colorScheme: 'light' })
      await page.reload()
      await page.locator('#root .cx-theme[data-theme="light"]').first().waitFor()
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 1440), `${id} overflows at 1440px light`)
      await page.screenshot({ path: path.join(root, 'parity/steady-ui-usage', `${id}-1440-light.png`), animations: 'disabled', fullPage: true })
    } else {
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 390), `${id} overflows at 390px`)
    }
  } finally {
    await page.emulateMedia({ colorScheme: null })
    await page.setViewportSize(viewport)
  }
}

const root = fileURLToPath(new URL('..', import.meta.url))
const pkgDir = path.resolve(root, '../packages/studio')
const tooling = createRequire(import.meta.url)
const readJson = async file => JSON.parse(await fs.readFile(file, 'utf8'))
const manifest = await readJson(path.join(pkgDir, 'package.json'))
const args = process.argv.slice(2)
const browserCheck = args.includes('--browser')
const tarball = path.resolve(args.find(arg => !arg.startsWith('--')) ??
  path.join(pkgDir, `${manifest.name.replace(/^@/, '').replace('/', '-')}-${manifest.version}.tgz`))
const hash = source => createHash('sha256').update(source).digest('hex')

const archive = await fs.readFile(tarball)
const host = await fs.mkdtemp(path.join(os.tmpdir(), 'steady-ui-usage-'))
const write = (name, content) => fs.writeFile(path.join(host, name), content)
const run = (file, args) => execFileSync(file, args, { cwd: host, stdio: 'inherit', timeout: 180_000 })
const report = {
  tarball: path.basename(tarball), sha256: hash(archive),
  examples: [], typechecked: false, bundled: false, browser: browserCheck ? [] : undefined,
}
const reportPath = path.join(root, 'parity/steady-ui-usage', new Date().toISOString().replace(/[:.]/g, '-') + '.json')
let server, browser
try {
  await fs.mkdir(path.join(host, 'examples'))
  const ids = new Set()
  assert(steadyCatalog.length > 0, 'Empty gallery')
  const examples = steadyCatalog.flatMap(({ id, example, snippets }) => [
    { id, example }, ...snippets.map(({ code }, index) => ({ id: id + '-example-' + (index + 1), example: code })),
  ])
  for (const { id, example } of examples) {
    assert(/^[\w-]+$/.test(id) && !ids.has(id), 'Invalid or duplicate example ' + id)
    ids.add(id)
    const imports = parse(example, { sourceType: 'module', plugins: ['jsx', 'typescript'] })
      .program.body.filter(node => node.type === 'ImportDeclaration')
    const pkg = imports.find(node => node.source.value === '@steady-ui/studio')
    assert(pkg?.specifiers.length, id + ': missing named package import')
    for (const item of imports) {
      assert(['react', '@steady-ui/studio', '@steady-ui/studio/styles.css'].includes(item.source.value), id + ': ' + item.source.value)
      if (item.source.value === '@steady-ui/studio') {
        for (const spec of item.specifiers) {
          assert(spec.type === 'ImportSpecifier' && !/^Steady[A-Z]/.test(spec.imported.name), id + ': expected unprefixed named exports')
        }
      }
    }
    assert(imports.some(item => item.source.value === '@steady-ui/studio/styles.css'), id + ': missing stylesheet')
    await write('examples/' + id + '.tsx', example)
    report.examples.push({ id, sha256: hash(example) })
  }

  // All modules, including TypeScript and Vite, resolve inside this new host.
  const version = name => tooling(name + '/package.json').version
  await write('steady-ui.tgz', archive)
  await write('package.json', JSON.stringify({
    name: 'steady-ui-usage-consumer', private: true, type: 'module',
    dependencies: { '@steady-ui/studio': 'file:./steady-ui.tgz', react: version('react'), 'react-dom': version('react-dom') },
    devDependencies: Object.fromEntries(['typescript', 'vite', '@types/react', '@types/react-dom'].map(name => [name, version(name)])),
  }))
  run('npm', ['install', '--include=dev', '--include=optional', '--prefer-offline', '--ignore-scripts', '--no-audit', '--no-fund'])
  const hostRequire = createRequire(path.join(host, 'package.json'))
  report.version = checkInstalledManifest(pkgDir, path.join(host, 'node_modules/@steady-ui/studio')).version
  assert.equal(await fs.realpath(path.join(host, 'node_modules/@steady-ui/studio')), path.join(await fs.realpath(host), 'node_modules/@steady-ui/studio'))
  await write('tsconfig.json', JSON.stringify({
    compilerOptions: {
      target: 'ES2022', lib: ['ES2022', 'DOM', 'DOM.Iterable'], jsx: 'react-jsx', module: 'ESNext',
      moduleResolution: 'Bundler', strict: true, noEmit: true, noUncheckedSideEffectImports: true,
      skipLibCheck: true, types: ['react', 'react-dom', 'vite/client'],
    },
    include: ['examples', 'main.tsx'],
  }))
  await write('index.html', '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>Steady UI usage</title><div id="root"></div><script type="module" src="/main.tsx"></script></html>')
  await write('main.tsx', `import { createRoot } from 'react-dom/client'
import type { ComponentType } from 'react'
const examples = import.meta.glob<{ default: ComponentType }>('./examples/*.tsx')
const load = examples['./examples/' + location.hash.slice(1) + '.tsx']
if (!load) throw new Error('Unknown example: ' + location.hash)
load().then(({ default: Example }) => createRoot(document.getElementById('root')!).render(<Example />))
`)
  const tsPackage = path.join(host, 'node_modules/typescript/package.json')
  const compiler = (await readJson(tsPackage)).bin.tsc
  run(process.execPath, [path.join(path.dirname(tsPackage), compiler), '-p', 'tsconfig.json'])
  report.typechecked = true
  const vite = await import(pathToFileURL(hostRequire.resolve('vite')).href)
  const config = { root: host, configFile: false, publicDir: false, logLevel: 'error' }
  await vite.build(config)
  report.bundled = true
  if (browserCheck) {
    server = await vite.preview({ ...config, preview: { host: '127.0.0.1', port: 0 } })
    browser = await launchTestBrowser()
    const url = 'http://127.0.0.1:' + server.httpServer.address().port
    const page = await browser.newPage()
    await fs.mkdir(path.dirname(reportPath), { recursive: true })
    for (const id of ids) {
      const errors = []
      const onError = error => errors.push(error.message)
      page.on('pageerror', onError)
      try {
        // A unique query causes a fresh document, React root and module graph for each example.
        await page.goto(url + '/?' + id + '#' + id)
        await page.locator('#root .cx-theme').first().waitFor({ state: 'visible', timeout: 8000 })
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
        if (id === 'codex-button') {
          await page.getByRole('button', { name: '保存' }).click()
          await page.getByRole('button', { name: '已保存', disabled: true }).waitFor()
        }
        if (id === 'codex-calendar-heatmap') {
          const grid = page.getByRole('grid', { name: '每日活动次数' })
          const zero = grid.getByRole('button', { name: '2026-02-04 · 0 次' })
          const missing = grid.getByRole('gridcell', { name: '2026-02-05 未记录' })
          assert.equal(await missing.getAttribute('aria-disabled'), 'true')
          assert.equal(await missing.getByRole('button').count(), 0)
          await zero.click()
          assert.equal(await zero.getAttribute('aria-pressed'), 'true')
          await zero.press('ArrowLeft')
          const previous = grid.getByRole('button', { name: '2026-02-03 · 8 次' })
          await previous.and(page.locator(':focus')).waitFor()
          await previous.press('Enter')
          assert.equal(await previous.getAttribute('aria-pressed'), 'true')
        }
        if (id === 'codex-sankey-chart' || id === 'codex-sankey-chart-example-1') {
          const portfolio = id === 'codex-sankey-chart'
          const chart = page.getByRole('figure', { name: portfolio ? '组合资金流向' : '产品用户转化路径' })
          const values = portfolio ? [50, 20, 10, 10, 20, 10, 60, 30, 10, 20] : [400, 600, 240, 160, 96, 144]
          const shares = portfolio ? ['62.5%', '25%', '12.5%', '25%', '50%', '25%', '100%', '75%', '25%', '100%'] :
            ['40%', '60%', '60%', '40%', '40%', '60%']
          const bands = chart.locator('[data-sankey-band]')
          assert.deepEqual(await chart.getByRole('cell').allTextContents(), values.flatMap((v, i) => [String(v), shares[i]]))
          const thickness = await bands.evaluateAll(paths => paths.map(path => Number(path.dataset.sankeyBand)))
          assert.equal(thickness.length, values.length)
          values.forEach((v, i) => assert.ok(Math.abs(thickness[i] / thickness[0] - v / values[0]) < .001))
          const row = chart.getByRole('button', { name: portfolio ? '新增资金 → 股票' : '访问 → 注册' })
          await row.press('Enter')
          assert.equal(await row.getAttribute('aria-pressed'), 'true')
          assert.equal(await bands.first().getAttribute('data-selected'), 'true')
          // Near the source edge the ribbon's center lies inside its fill.
          const hit = await bands.first().evaluate(path => {
            const commands = path.getAttribute('d').split(' ')
            return new DOMPoint(Number(commands[1]) + 2, Number(commands[2]) + Number(path.dataset.sankeyBand) / 2)
              .matrixTransform(path.getScreenCTM()).toJSON()
          })
          await page.mouse.click(hit.x, hit.y)
          assert.equal(await row.getAttribute('aria-pressed'), 'false')
        }
        if (id === 'codex-sunburst-chart' || id === 'codex-sunburst-chart-example-1') {
          const portfolio = id === 'codex-sunburst-chart'
          const chart = page.getByRole('figure', { name: portfolio ? '持仓按资产类别与标的分布' : '产品功能按模块使用分布' })
          const segments = chart.locator('[data-sunburst-segment]')
          const spans = portfolio ? [.6, .36, .24, .3, .21, .09, .1, .1] : [.6, .35, .25, .24, .14, .1, .16, .112, .048]
          const geometry = await segments.evaluateAll(circles => circles.map(circle => ({
            level: Number(circle.dataset.sunburstSegment),
            radius: circle.r.baseVal.value,
            span: Number(circle.getAttribute('stroke-dasharray').split(' ')[0]),
          })))
          assert.equal(geometry.length, spans.length)
          geometry.forEach(({ level, radius, span }, i) => {
            assert.ok(Math.abs(span - (spans[i] - .004)) < .0001)
            assert.equal(radius > geometry[0].radius, level === 1)
          })
          assert.deepEqual(await chart.getByRole('cell').allTextContents(), portfolio
            ? ['60', '60%', '36', '60%', '24', '40%', '30', '30%', '21', '70%', '9', '30%', '10', '10%', '10', '100%']
            : ['600', '60%', '350', '58.3%', '250', '41.7%', '240', '24%', '140', '58.3%', '100', '41.7%', '160', '16%', '112', '70%', '48', '30%'])
          const child = chart.getByRole('button', { name: portfolio ? /沪深300ETF.*权益类/ : /仪表盘.*分析/ })
          await child.press('Enter')
          assert.equal(await child.getAttribute('aria-pressed'), 'true')
          assert.equal(await segments.nth(1).getAttribute('data-selected'), 'true')
          const hit = await segments.first().evaluate(circle => {
            const angle = .15 * 2 * Math.PI
            const radius = circle.r.baseVal.value
            return new DOMPoint(radius * Math.cos(angle), radius * Math.sin(angle)).matrixTransform(circle.getScreenCTM()).toJSON()
          })
          await page.mouse.click(hit.x, hit.y)
          assert.equal(await child.getAttribute('aria-pressed'), 'false')
          assert.equal(await segments.first().getAttribute('data-selected'), 'true')
        }
        if (id === 'codex-waffle-chart' || id === 'codex-waffle-chart-example-1') {
          const strategy = id === 'codex-waffle-chart'
          const chart = page.getByRole('figure', { name: strategy ? '策略交易结果分布' : '产品套餐用户占比' })
          const cells = chart.locator('[data-waffle-cell]')
          assert.equal(await cells.count(), 100)
          assert.deepEqual(await chart.getByRole('cell').allTextContents(), strategy
            ? ['137', '54.8%', '18', '7.2%', '95', '38%'] : ['637', '63.7%', '271', '27.1%', '92', '9.2%'])
          const sizes = strategy ? [55, 7, 38] : [64, 27, 9]
          assert.deepEqual(await cells.evaluateAll(all => all.map(cell => Number(cell.dataset.waffleCell))),
            sizes.flatMap((size, category) => Array(size).fill(category)))
          const size = await cells.first().evaluate(cell => {
            const { width, height } = cell.getBoundingClientRect()
            return { width, height }
          })
          assert.ok(size.width > 0 && Math.abs(size.width - size.height) < .1)
        }
        if (id === 'codex-gauge-chart' || id === 'codex-gauge-chart-example-1') {
          const strategy = id === 'codex-gauge-chart'
          const chart = page.getByRole('figure', { name: strategy ? '策略风险评分' : '产品服务健康度' })
          assert.equal(await chart.locator('.cx-gauge-value').textContent(), strategy ? '68分' : '99.3%')
          assert.equal(await chart.locator('.cx-gauge-status').textContent(), strategy ? '偏高' : '健康')
          assert.deepEqual(await chart.locator('[data-gauge-tick] text').allTextContents(),
            strategy ? ['0', '25', '50', '75', '100'] : ['90', '95', '98', '100'])
          assert.deepEqual(await chart.locator('[data-gauge-section]').evaluateAll(paths => paths.map(path => path.getAttribute('stroke'))),
            strategy ? ['#3b9c89', '#6899ca', '#c88c3f', '#cb6964'] : ['#cb6964', '#c88c3f', '#3b9c89'])
          const fraction = await chart.locator('[data-gauge-pointer]').evaluate(line => {
            const dx = line.x2.baseVal.value - line.x1.baseVal.value
            const dy = line.y1.baseVal.value - line.y2.baseVal.value
            return 1 - Math.atan2(dy, dx) / Math.PI
          })
          assert.ok(Math.abs(fraction - (strategy ? .68 : .93)) < .001)
        }
        if (id === 'codex-bullet-chart' || id === 'codex-bullet-chart-example-1') {
          const strategy = id === 'codex-bullet-chart'
          const chart = page.getByRole('figure', { name: strategy ? '策略收益达标' : '产品转化目标' })
          assert.deepEqual(await chart.locator('dd').allTextContents(), strategy ? ['11.4%', '10%'] : ['4.2%', '5%'])
          assert.deepEqual(await chart.locator('.cx-bullet-axis span').allTextContents(), strategy ? ['-5%', '15%'] : ['0%', '8%'])
          assert.deepEqual(await chart.locator('.cx-bullet-interval').allTextContents(),
            strategy ? ['-5% 至 0%', '0% 至 10%', '10% 至 15%'] : ['0% 至 3%', '3% 至 5%', '5% 至 8%'])
          const positions = await chart.locator('.cx-bullet-track').evaluate(track => {
            const { left, width } = track.getBoundingClientRect()
            return [...track.querySelectorAll('[data-bullet-band], .cx-bullet-actual, .cx-bullet-target')].map(element => {
              const rect = element.getBoundingClientRect()
              const isTarget = element.classList.contains('cx-bullet-target')
              return [((rect.left - left) + (isTarget ? rect.width / 2 : 0)) / width, rect.width / width]
            })
          })
          const expected = strategy ? [[0, .25], [.25, .5], [.75, .25], [.25, .57], [.75]] :
            [[0, .375], [.375, .25], [.625, .375], [0, .525], [.625]]
          assert.equal(positions.length, expected.length)
          expected.forEach((mark, i) => mark.forEach((value, j) => assert.ok(Math.abs(positions[i][j] - value) < .001)))
        }
        if (id === 'codex-radial-bar-chart' || id === 'codex-radial-bar-chart-example-1') {
          const strategy = id === 'codex-radial-bar-chart'
          const chart = page.getByRole('figure', { name: strategy ? '策略目标达成率' : '产品功能使用率' })
          const values = strategy ? [92.5, 81, 67.5, 100] : [76, 59, 43, 28]
          assert.equal(await chart.locator('.cx-radial-scale').textContent(), '0–100%')
          assert.deepEqual(await chart.getByRole('cell').allTextContents(), values.map(value => value + '%'))
          const bars = await chart.locator('circle[data-radial-bar]').evaluateAll(elements => elements.map(el => ({
            radius: el.r.baseVal.value,
            pathLength: Number(el.getAttribute('pathLength')),
            dash: el.getAttribute('stroke-dasharray')?.split(' ').map(Number),
            x: el.getCTM().a,
            y: el.getCTM().b,
          })))
          assert.equal(bars.length, values.length)
          bars.forEach(({ radius, pathLength, dash, x, y }, i) => {
            assert.ok(i === 0 || radius < bars[i - 1].radius)
            assert.equal(pathLength, 1)
            assert.ok(Math.abs(x) < .001 && y < 0, 'all bars start at the top')
            if (values[i] === 100) assert.equal(dash, undefined)
            else {
              assert.ok(Math.abs(dash[0] - values[i] / 100) < .0001)
              assert.ok(Math.abs(dash[0] + dash[1] - 1) < .0001)
            }
          })
        }
        if (id === 'codex-radar-chart' || id === 'codex-radar-chart-example-1') {
          const strategy = id === 'codex-radar-chart'
          const chart = page.getByRole('article', { name: strategy ? '策略评分' : '产品能力' })
          const surface = chart.getByRole('slider')
          const scores = strategy
            ? [[92, 55, 63, 52, 86], [68, 88, 91, 85, 72]]
            : [[5, 2, 1.5, 1, 2, 2.5], [4.5, 4.5, 4.5, 3, 3.5, 3.5], [3.5, 5, 4, 5, 4.5, 5]]
          const max = strategy ? 100 : 5
          const radii = await surface.evaluate(el => {
            const axes = [...el.querySelectorAll('[data-radar-axis]')]
            return [...el.querySelectorAll('[data-radar-series]')].map(series =>
              [...series.querySelectorAll('circle')].map((point, i) => {
                const axis = axes[i]
                const centerX = axis.x1.baseVal.value, centerY = axis.y1.baseVal.value
                return Math.hypot(point.cx.baseVal.value - centerX, point.cy.baseVal.value - centerY)
                  / Math.hypot(axis.x2.baseVal.value - centerX, axis.y2.baseVal.value - centerY)
              }))
          })
          assert.equal(await surface.locator('[data-radar-shape]').count(), scores.length)
          assert.equal(radii.length, scores.length)
          scores.forEach((series, j) => {
            assert.equal(radii[j].length, series.length)
            series.forEach((score, i) => assert.ok(Math.abs(radii[j][i] - score / max) < .001))
          })
          await surface.press('Home')
          await surface.press('ArrowRight')
          assert.equal(await surface.getAttribute('aria-valuetext'),
            strategy ? '抗回撤，趋势动量 55分，质量低波 88分' : '报表分析，基础版 2分，团队版 4.5分，企业版 5分')
          await chart.getByRole('button', { name: '查看数据表' }).click()
          assert.deepEqual(await chart.getByRole('row').nth(2).locator('th, td').allTextContents(),
            strategy ? ['抗回撤', '55', '88'] : ['报表分析', '2', '4.5', '5'])
        }
        if (id === 'codex-composite-chart' || id === 'codex-composite-chart-example-1') {
          const revenue = id === 'codex-composite-chart'
          const chart = page.getByRole('article', { name: revenue ? '营收与同比增速' : '成交量与收盘价' })
          const surface = chart.getByRole('slider')
          const axis = side => surface.locator('[data-y-axis="' + side + '"] text').allTextContents()
          assert.deepEqual(await axis('left'), revenue ? ['100', '0', '50'] : ['36', '0', '18'])
          assert.deepEqual(await axis('right'), revenue ? ['16', '-4', '0'] : ['33.6', '31.2', '32.4'])
          const heights = await surface.locator('svg g[fill] > rect').evaluateAll(bars => bars.map(b => b.height.baseVal.value))
          const quantities = revenue ? [62, 78, 74, 100] : [24, 36, 28, 20, 32]
          assert.equal(heights.length, quantities.length)
          const maxHeight = Math.max(...heights)
          quantities.forEach((v, i) => assert.ok(Math.abs(heights[i] / maxHeight - v / Math.max(...quantities)) < .001))
          const path = surface.locator('path[stroke="currentColor"]')
          const points = await path.evaluate(el => el.getAttribute('d').split(' ').map(point => point.slice(1).split(',').map(Number)))
          const centers = await surface.locator('svg g[fill] > rect').evaluateAll(bars => bars.map(b => b.x.baseVal.value + b.width.baseVal.value / 2))
          points.forEach(([x], i) => assert.ok(Math.abs(x - centers[i]) < .01))
          const ys = points.map(([, y]) => y)
          const prices = revenue ? [-4, 8, 5, 16] : [31.2, 32.4, 31.8, 33.1, 33.6]
          assert.equal(ys.length, prices.length)
          const min = Math.min(...prices), max = Math.max(...prices)
          const floor = await surface.locator('svg g[fill] > rect').first().evaluate(b => b.y.baseVal.value + b.height.baseVal.value)
          prices.forEach((v, i) => assert.ok(Math.abs(ys[i] - (floor - maxHeight * (v - min) / (max - min))) < .01))
          await surface.press('Home')
          await surface.press('ArrowRight')
          assert.equal(await surface.getAttribute('aria-valuetext'),
            revenue ? 'Q2，营收 78亿元，同比增速 8%' : '11/24，成交量 36万手，收盘价 32.4元')
          await chart.getByRole('button', { name: '查看数据表' }).click()
          assert.deepEqual(await chart.getByRole('row').nth(2).locator('th, td').allTextContents(),
            revenue ? ['Q2', '78', '8'] : ['11/24', '36', '32.4'])
        }
        if (id === 'codex-funnel-chart' || id === 'codex-funnel-chart-example-1') {
          const stock = id === 'codex-funnel-chart'
          const chart = page.getByRole('table', { name: stock ? '选股策略筛选' : '用户转化' })
          const rows = chart.locator('tbody tr')
          assert.deepEqual(await rows.locator('td:first-of-type').allTextContents(),
            stock ? ['1,200', '900', '540', '216', '54'] : ['10,000', '6,400', '3,200', '1,920', '864'])
          assert.deepEqual(await rows.locator('td:last-child').allTextContents(),
            stock ? ['—', '75%', '60%', '40%', '25%'] : ['—', '64%', '50%', '60%', '45%'])
          const widths = await chart.locator('polygon').evaluateAll(polygons => polygons.map(p =>
            p.points.getItem(1).x - p.points.getItem(0).x))
          const expected = stock ? [100, 75, 45, 18, 4.5] : [100, 64, 32, 19.2, 8.64]
          assert.equal(widths.length, expected.length)
          widths.forEach((width, i) => assert.ok(Math.abs(width - expected[i]) < 0.001))
        }
        if (id === 'codex-portfolio-calendar') {
          const grid = page.getByRole('grid', { name: '每日收益' })
          const baseline = grid.getByRole('button', { name: /2026-03-02.*统计起点/ })
          const [message] = await Promise.all([page.waitForEvent('console', msg => msg.type() === 'log'), baseline.click()])
          assert.equal(await message.args()[0].jsonValue(), '2026-03-02')
          assert.equal(await baseline.getAttribute('aria-pressed'), 'true')
          await page.getByRole('button', { name: '收益率', exact: true }).click()
          await grid.getByRole('button', { name: /2026-03-03.*\+2\.00%/ }).waitFor()
          for (const scale of ['周', '月', '年']) {
            await page.getByRole('button', { name: scale, exact: true }).click()
            await page.getByRole('grid', { name: '分期收益' }).waitFor()
          }
        }
        if (id === 'codex-calendar-heatmap-example-1') {
          const activity = page.getByRole('grid', { name: '每日活动次数' })
          const returns = page.getByRole('grid', { name: '每日收益' })
          const callbackDay = activity.getByRole('button', { name: '2026-02-04 · 0 次' })
          await callbackDay.click()
          assert.equal(await returns.getByRole('button', { name: '2026-02-04 · 0%' }).getAttribute('aria-pressed'), 'true')
          await callbackDay.press('ArrowRight')
          const friday = activity.getByRole('button', { name: '2026-02-06 · 11 次' })
          await friday.and(page.locator(':focus')).waitFor()
          await friday.press('Enter')
          assert.equal(await returns.getByRole('button', { name: '2026-02-06 · +0.8%' }).getAttribute('aria-pressed'), 'true')
          await friday.press('Escape')
          await activity.locator('.cx-chart-readout').waitFor({ state: 'hidden' })
          const background = el => el.evaluate(node => getComputedStyle(node).backgroundColor)
          assert.notEqual(await background(activity.getByRole('button', { name: '2026-02-01 · 2 次' })), await background(friday))
          assert.notEqual(await background(callbackDay), await background(activity.getByRole('gridcell', { name: '2026-02-05 未记录' }).locator('.cx-cal-tile')))
        }
        if (id === 'codex-sparkline') {
          const trend = page.getByRole('img', { name: /访问量/ })
          assert.equal((await trend.locator('path').getAttribute('d')).match(/M/g).length, 2)
        }
        if (['codex-pie-chart', 'codex-donut-chart'].includes(id)) {
          const chart = page.getByRole('img', { name: '持仓占比' })
          assert.equal(await chart.locator('circle').count(), 5)
          const legend = page.getByRole('table', { name: '持仓占比明细' })
          assert.deepEqual(await legend.locator('tbody td:last-child').allTextContents(), ['48%', '23%', '14%', '9%', '6%'])
        }
        if (['codex-pie-chart-example-1', 'codex-donut-chart-example-1'].includes(id)) {
          const charts = page.getByRole('img', { name: /持仓占比/ })
          assert.equal(await charts.count(), 2)
          const [pie, donut] = await charts.evaluateAll(async elements => Promise.all(elements.map(async svg => {
            const img = new Image()
            img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg))
            await img.decode()
            const canvas = document.createElement('canvas')
            canvas.width = canvas.height = 160
            const ctx = canvas.getContext('2d', { willReadFrequently: true })
            ctx.drawImage(img, 0, 0, 160, 160)
            const pixel = (x, y) => Array.from(ctx.getImageData(Math.round(x), Math.round(y), 1, 1).data)
            // Sample inside the midpoint of each asset, clockwise from twelve o'clock.
            const rim = [0.24, 0.595, 0.78, 0.895, 0.97].map(fraction => {
              const angle = fraction * 2 * Math.PI
              return pixel(80 + 70 * Math.sin(angle), 80 - 70 * Math.cos(angle))
            })
            return { rim, interior: pixel(87, 106) }
          })))
          assert.deepEqual(pie.rim, [[84,122,197,255], [57,155,154,255], [148,122,197,255], [206,150,83,255], [131,144,159,255]])
          assert.deepEqual(donut.rim, pie.rim)
          assert.equal(pie.interior[3], 255)
          assert.equal(donut.interior[3], 0)
        }
        if (id === 'codex-allocation') {
          const chart = page.getByRole('article', { name: '持仓配置' })
          await chart.getByRole('slider').press('Home')
          assert.match(await chart.getByRole('slider').getAttribute('aria-valuetext'), /股票.*48%/)
          await chart.getByRole('button', { name: '查看数据表' }).click()
          assert.equal(await chart.locator('tbody tr').count(), 5)
        }
        if (id === 'codex-sparkline-example-1') {
          const table = page.getByRole('table', { name: '分渠道访问量' })
          const svg = name => table.getByRole('img', { name: new RegExp(name) })
          assert.equal((await svg('搜索引擎').locator('path').getAttribute('d')).match(/M/g).length, 2)
          assert.equal(await svg('合作推荐').locator('circle').count(), 1)
          assert.equal(await svg('线下活动.*暂无数据').textContent(), '—')
          const heights = await table.locator('tbody tr').evaluateAll(rows => rows.map(row => row.getBoundingClientRect().height))
          // In a collapsed table the first body row shares half of the 1px header border.
          assert.ok(Math.max(...heights) - Math.min(...heights) <= 0.5, 'Sparkline row heights: ' + heights.join(', '))
          assert.deepEqual(await table.locator('svg').evaluateAll(charts =>
            charts.map(chart => chart.getBoundingClientRect().height)), [24, 24, 24, 24])
        }
        if (id === 'codex-sparkline-example-2') {
          await page.getByText('1,286', { exact: true }).waitFor()
          const chart = page.getByRole('img', { name: /近七日访问量/ })
          assert.equal((await chart.boundingBox()).width, 108)
          assert.equal((await chart.locator('path').getAttribute('d')).match(/L/g).length, 6)
        }
        if (id === 'codex-stock-watchlist') {
          const trend = page.getByRole('img', { name: '星河科技收盘走势' })
          assert.equal((await trend.boundingBox()).width, 56)
          const other = page.getByRole('button', { name: /松岭能源/ })
          await other.press('Enter')
          assert.equal(await other.getAttribute('aria-pressed'), 'true')
        }
        if (id === 'codex-number-input') {
          const fee = page.getByRole('spinbutton', { name: '单边费用（bp）' })
          await page.getByText('未填写').waitFor()
          await fee.fill('0')
          await page.getByText('0 bp', { exact: true }).waitFor()
          await fee.press('ArrowUp')
          await page.getByText('0.1 bp', { exact: true }).waitFor()
          await fee.fill('')
          await page.getByText('未填写').waitFor()
          await fee.pressSequentially('0.5')
          await page.getByText('0.5 bp', { exact: true }).waitFor()
        }
        if (id === 'codex-accordion') {
          const data = page.getByRole('button', { name: '数据范围' })
          const cost = page.getByRole('button', { name: '成交成本' })
          const benchmark = page.getByRole('button', { name: '对照基准' })
          assert.equal(await data.getAttribute('aria-expanded'), 'true')
          await data.press('ArrowDown')
          assert.equal(await cost.evaluate(el => el === document.activeElement), true)
          await cost.press('Enter')
          assert.equal(await cost.getAttribute('aria-expanded'), 'true')
          assert.equal(await data.getAttribute('aria-expanded'), 'false')
          const panel = page.getByRole('group', { name: '成交成本' })
          assert.equal(await panel.getAttribute('id'), await cost.getAttribute('aria-controls'))
          await cost.press('End')
          assert.equal(await benchmark.evaluate(el => el === document.activeElement), true)
          await benchmark.press('Space')
          assert.equal(await cost.getAttribute('aria-expanded'), 'false')
          assert.equal(await benchmark.getAttribute('aria-expanded'), 'true')
        }
        if (id === 'codex-accordion-example-1') {
          const rules = page.getByRole('button', { name: '交易规则' })
          const factors = page.getByRole('button', { name: '因子设置' })
          const frequency = page.getByRole('textbox', { name: '调仓频率' })
          await frequency.fill('每周')
          await factors.click()
          assert.equal(await rules.getAttribute('aria-expanded'), 'true')
          const factor = page.getByRole('textbox', { name: '因子名称' })
          await factor.fill('质量')
          await factors.click()
          assert.equal(await factor.count(), 0)
          await factors.click()
          assert.equal(await factor.inputValue(), '质量')
          assert.equal(await frequency.inputValue(), '每周')
          await factor.fill('')
          await factors.click()
          await page.getByRole('button', { name: '保存草稿' }).click()
          assert.equal(await factors.getAttribute('aria-expanded'), 'true')
          assert.equal(await factor.evaluate(el => el === document.activeElement), true)
        }
        if (id === 'codex-strategy-config') {
          const field = name => page.getByRole('spinbutton', { name, exact: true })
          const save = page.getByRole('button', { name: '保存策略草稿' })
          const holdings = field('持仓数量'), fee = field('单边费用（bp）')
          const tags = page.getByRole('combobox', { name: '策略标签' })
          await tags.fill('低波动')
          await tags.press('Enter')
          await holdings.fill('0')
          assert(await holdings.evaluate(el => el.validity.rangeUnderflow))
          await holdings.fill('6')
          await fee.fill('')
          await save.click()
          assert(await fee.evaluate(el => el.validity.valueMissing))
          await fee.fill('0')
          await page.getByText('因子权重', { exact: true }).click()
          await page.getByRole('button', { name: '添加因子' }).click()
          await page.getByRole('textbox', { name: '因子 1' }).fill('质量')
          await page.getByRole('button', { name: '添加因子' }).click()
          await page.getByRole('textbox', { name: '因子 2' }).fill('动量')
          const weight = field('权重（%）').last()
          await weight.fill('')
          assert(await weight.evaluate(el => el.validity.valueMissing))
          await weight.fill('0')
          const weightSection = page.getByRole('button', { name: '因子权重' })
          const backtestSection = page.getByRole('button', { name: '回测区间、仓位与成本' })
          await backtestSection.click()
          assert.equal(await weightSection.getAttribute('aria-expanded'), 'true')
          await weightSection.click()
          await weightSection.click()
          assert.equal(await weight.inputValue(), '0')
          assert.equal(await backtestSection.getAttribute('aria-expanded'), 'true')
          const [log] = await Promise.all([page.waitForEvent('console', msg => msg.type() === 'log'), save.click()])
          const saved = await log.args()[0].jsonValue()
          assert.equal(saved.holdings, 6)
          assert.equal(saved.feeBps, 0)
          assert.deepEqual(saved.tags, ['低波动'])
          assert.deepEqual(saved.weights.map(item => item.weight), [100, 0])
        }
        if (id === 'codex-range-slider') {
          const lower = page.getByRole('slider', { name: /下限/ })
          const upper = page.getByRole('slider', { name: /上限/ })
          await lower.press('ArrowRight')
          assert.equal(await lower.inputValue(), '16')
          await lower.press('Tab')
          assert(await upper.evaluate(el => el === document.activeElement))
          await upper.press('Home')
          assert.equal(await upper.inputValue(), '16')
          await lower.press('ArrowRight')
          assert.equal(await lower.inputValue(), '16')
          await upper.press('End')
          assert.equal(await upper.inputValue(), '50')
        }
        if (id === 'codex-range-slider-example-1') {
          const sector = page.getByRole('combobox', { name: '行业' })
          await sector.fill('软件')
          await sector.press('ArrowDown')
          await sector.press('Enter')
          await sector.press('Escape')
          const upperInput = page.getByRole('spinbutton', { name: '市盈率上限' })
          await upperInput.fill('30')
          await upperInput.press('Enter')
          assert.deepEqual(await page.getByRole('table', { name: '估值增长明细' }).getByRole('rowheader').allTextContents(), ['远山数据'])
          await page.getByRole('button', { name: '重置区间' }).click()
          const lower = page.getByRole('slider', { name: /下限/ })
          const thumb = lower.locator('xpath=ancestor::*[contains(@class,"cx-range-thumb")][1]')
          const track = await page.locator('.cx-range-track').boundingBox()
          const box = await thumb.boundingBox()
          await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
          await page.mouse.down()
          await page.mouse.move(track.x + track.width * 0.8, box.y + box.height / 2, { steps: 10 })
          await page.mouse.up()
          assert(Number(await lower.inputValue()) > 28 && Number(await lower.inputValue()) <= 38)
          const rows = page.getByRole('table', { name: '估值增长明细' }).getByRole('rowheader')
          assert.deepEqual(await rows.allTextContents(), ['星河软件'])
          const plot = page.getByRole('slider', { name: '估值与增长查值' })
          assert.equal(await plot.getAttribute('aria-valuemax'), '0')
          assert.match(await plot.getAttribute('aria-valuetext'), /星河软件/)
          await lower.press('End')
          assert.equal(await rows.count(), 0)
          await page.getByText('暂无可绘制数据').waitFor()
          await page.getByRole('button', { name: '重置区间' }).click()
          assert.deepEqual(await rows.allTextContents(), ['星河软件', '远山数据'])
          assert.equal(await plot.getAttribute('aria-valuemax'), '1')
          await plot.press('End')
          assert.match(await plot.getAttribute('aria-valuetext'), /远山数据/)
          await page.getByRole('button', { name: '移除软件' }).waitFor()
        }
        if (id === 'codex-drawer') {
          const trigger = page.getByRole('button', { name: '筛选' })
          const drawer = page.getByRole('dialog', { name: '筛选' })
          await trigger.press('Enter')
          await drawer.getByRole('textbox', { name: '标的' }).fill('ABC')
          await page.keyboard.press('Tab')
          assert(await drawer.evaluate(el => el.contains(document.activeElement)))
          await page.keyboard.press('Escape')
          await drawer.waitFor({ state: 'hidden' })
          await page.waitForFunction(el => el === document.activeElement, await trigger.elementHandle())
          await trigger.click()
          assert.equal(await drawer.getByRole('textbox').inputValue(), 'ABC')
          await drawer.getByRole('button', { name: '关闭' }).click()
          await page.waitForFunction(el => el === document.activeElement, await trigger.elementHandle())
        }
        if (id === 'codex-tabs') {
          const first = page.getByRole('tab', { name: '待处理' })
          await first.press('ArrowRight')
          const selected = page.getByRole('tab', { name: '已完成', selected: true })
          await selected.waitFor()
          const panel = page.getByRole('tabpanel', { name: '已完成' })
          assert.equal(await selected.getAttribute('aria-controls'), await panel.getAttribute('id'))
          assert.match(await panel.innerText(), /已结算/)
          await selected.press('Home')
          assert.equal(await first.getAttribute('aria-selected'), 'true')
        }
        if (id === 'codex-portfolio-ledger') {
          const positions = page.getByRole('tab', { name: '持仓' })
          const gains = page.getByRole('tab', { name: '个股盈亏' })
          const trades = page.getByRole('tab', { name: '成交' })
          await positions.press('ArrowRight')
          await page.getByRole('tabpanel', { name: '个股盈亏' }).getByRole('table', { name: '逐股盈亏' }).waitFor()
          await gains.press('End')
          const rows = page.locator('table').filter({ has: page.locator('caption', { hasText: '逐笔成交' }) }).locator('th[scope="row"]')
          assert.equal(await rows.count(), 2)
          const viewport = page.viewportSize()
          await page.setViewportSize({ width: 390, height: 844 })
          const trigger = page.getByRole('button', { name: /^筛选/ })
          await trigger.click()
          const drawer = page.getByRole('dialog', { name: '筛选' })
          const account = drawer.getByRole('combobox', { name: '账本账户' })
          const input = drawer.getByRole('combobox', { name: '筛选标的' })
          await account.selectOption('主账户')
          await input.fill('示')
          await drawer.getByRole('option', { name: '示例公司 · ABC' }).waitFor()
          await input.press('Escape')
          await drawer.getByRole('listbox').waitFor({ state: 'hidden' })
          assert.equal(await drawer.isVisible(), true)
          assert.equal(await input.inputValue(), '示')
          await input.press('ArrowDown')
          await drawer.getByRole('option', { name: '示例公司 · ABC' }).click()
          await drawer.getByRole('listbox').waitFor({ state: 'hidden' })
          assert.equal(await input.inputValue(), 'ABC')
          await input.fill('无此标的')
          assert.equal(await rows.count(), 0)
          await drawer.getByRole('button', { name: '清空搜索' }).click()
          assert.equal(await input.inputValue(), '')
          assert.equal(await account.inputValue(), '主账户')
          assert.equal(await rows.count(), 1)
          await input.press('Escape')
          await drawer.waitFor({ state: 'hidden' })
          await page.waitForFunction(el => el === document.activeElement, await trigger.elementHandle())
          assert.equal(await rows.count(), 1)
          await trades.press('Home')
          await page.getByRole('tabpanel', { name: '持仓' }).getByRole('table', { name: '快照持仓' }).waitFor()
          await page.setViewportSize(viewport)
          assert.equal(await page.getByRole('combobox', { name: '筛选标的' }).inputValue(), '')
          assert.equal(await page.getByRole('combobox', { name: '账本账户' }).inputValue(), '主账户')
        }
        if (id === 'codex-file-input') {
          const field = page.getByLabel('研究数据', { exact: true })
          const picked = { name: '研究样例.csv', mimeType: 'text/csv', buffer: Buffer.from('symbol,value\nXH,18') }
          const names = () => field.evaluate(input => Array.from(input.files, file => file.name))
          assert.ok(await field.evaluate(input => input.validity.valueMissing))
          await field.setInputFiles(picked)
          assert.deepEqual(await names(), ['研究样例.csv'])
          await field.dispatchEvent('cancel')
          assert.deepEqual(await names(), ['研究样例.csv'])
          await page.getByRole('button', { name: '确认文件' }).click()
          assert.equal(await page.getByLabel('已确认文件').textContent(), '研究样例.csv')
          await page.getByRole('button', { name: '清空文件' }).click()
          await field.and(page.locator(':focus')).waitFor({ timeout: 4000 })
          assert.ok(await field.evaluate(input => input.validity.valueMissing))
          await field.setInputFiles(picked)
          await page.getByRole('button', { name: '重置', exact: true }).click()
          await page.getByText('选择文件', { exact: true }).waitFor({ timeout: 4000 })
          assert.deepEqual(await names(), [])
        }
        if (id === 'codex-file-input-example-1') {
          const field = page.getByLabel('研究数据集')
          const names = () => field.evaluate(input =>
            new FormData(input.form).getAll('datasets').map(file => file.name).filter(Boolean))
          await page.getByRole('button', { name: '载入样例' }).click()
          assert.deepEqual(await names(), ['样例.csv'])
          await field.setInputFiles(['近一月.csv', '近一季.csv'].map(name => ({
            name, mimeType: 'text/csv', buffer: Buffer.from('value\n1'),
          })))
          await page.getByText('近一月.csv、近一季.csv', { exact: true }).waitFor({ timeout: 4000 })
          assert.deepEqual(await names(), ['近一月.csv', '近一季.csv'])
          await page.getByRole('button', { name: '重置选择' }).click()
          await page.getByText('选择文件', { exact: true }).waitFor({ timeout: 4000 })
          assert.deepEqual(await names(), [])
        }
        if (id === 'codex-file-button') {
          const trigger = page.getByRole('button', { name: '选择研究附件' })
          const attachment = { name: '笔记.txt', mimeType: 'text/plain', buffer: Buffer.from('example') }
          for (const expected of ['笔记.txt', '笔记.txt、笔记.txt']) {
            const [chooser] = await Promise.all([page.waitForEvent('filechooser'), trigger.press('Enter')])
            assert.ok(chooser.isMultiple())
            await chooser.setFiles(attachment)
            assert.equal(await page.getByLabel('已选附件').textContent(), expected)
            assert.equal(await chooser.element().evaluate(input => input.files.length), 0)
          }
        }
        if (id === 'codex-password-input') {
          const input = page.getByLabel('演示密码', { exact: true })
          assert.equal(await input.getAttribute('type'), 'password')
          assert.equal(await input.getAttribute('autocomplete'), 'current-password')
          await input.evaluate(element => {
            element.focus()
            element.setSelectionRange(1, 4)
          })
          await page.getByRole('button', { name: '显示密码' }).click()
          assert.equal(await input.getAttribute('type'), 'text')
          assert.deepEqual(await input.evaluate(element => [
            document.activeElement === element, element.selectionStart, element.selectionEnd,
          ]), [true, 1, 4])
          await input.press('Tab')
          const hide = page.getByRole('button', { name: '隐藏密码' })
          await hide.and(page.locator(':focus')).waitFor({ timeout: 4000 })
          await page.keyboard.press('Space')
          await page.getByRole('button', { name: '显示密码' }).and(page.locator(':focus')).waitFor({ timeout: 4000 })
          assert.equal(await input.getAttribute('type'), 'password')
          assert.equal(await input.inputValue(), 'demo-1234')
        }
        if (id === 'codex-timeline') {
          const list = page.getByRole('list', { name: '调仓运行记录' })
          assert.equal(await list.getByRole('listitem').count(), 3)
          assert.match(await list.locator('[aria-current="step"]').innerText(), /生成成交计划/)
          assert.equal(await list.locator('time').first().textContent(), '09:30')
        }
        if (id === 'codex-stepper') {
          const list = page.getByRole('list', { name: '策略创建流程' })
          assert.ok(await list.getByRole('button', { name: '配置规则' }).isDisabled())
          await page.getByRole('button', { name: '下一步' }).click()
          assert.match(await list.locator('[aria-current="step"]').innerText(), /配置规则/)
          await list.getByRole('button', { name: '选择数据' }).click()
          assert.match(await list.locator('[aria-current="step"]').innerText(), /选择数据/)
        }
        if (id === 'codex-table-of-contents') {
          const toc = page.getByRole('navigation', { name: '策略报告目录' })
          const root = page.getByRole('region', { name: '策略报告正文' })
          await toc.getByRole('link', { name: '风险检查' }).press('Enter')
          await toc.getByRole('link', { name: '风险检查' }).and(page.locator('[aria-current="location"]')).waitFor({ timeout: 4000 })
          await root.getByRole('heading', { name: '风险检查' }).and(page.locator(':focus')).waitFor({ timeout: 4000 })
          assert.ok(await root.evaluate(element => element.scrollTop > 0))
          await root.evaluate(element => { element.scrollTop = 0 })
          await toc.getByRole('link', { name: '策略摘要' }).and(page.locator('[aria-current="location"]')).waitFor({ timeout: 4000 })
        }
        if (id === 'codex-hover-card') {
          const trigger = page.getByRole('button', { name: '最大回撤', exact: true })
          const card = page.getByRole('dialog', { name: '最大回撤说明' })
          await trigger.hover()
          await card.waitFor({ timeout: 4000 })
          await card.hover()
          await card.getByText('回测期间净值从历史高点到随后低点的最大下跌幅度。').waitFor({ timeout: 4000 })
          await trigger.press('Enter')
          await card.and(page.locator(':focus')).waitFor({ timeout: 4000 })
          await page.keyboard.press('Escape')
          await card.waitFor({ state: 'hidden', timeout: 4000 })
          await trigger.and(page.locator(':focus')).waitFor({ timeout: 4000 })
        }
        if (id === 'codex-overflow-list') {
          const more = page.getByRole('button', { name: /还有 .* 项/ })
          await more.click({ timeout: 4000 })
          const rest = page.getByRole('dialog', { name: '行业筛选的其余项目' })
          await rest.getByRole('button', { name: '可再生能源' }).click({ timeout: 4000 })
          assert.equal(await page.getByLabel('当前行业').textContent(), '可再生能源')
          await rest.waitFor({ state: 'hidden', timeout: 4000 })
        }
        if (id === 'codex-number-formatter') {
          const values = await page.locator('dl dd').allTextContents()
          assert.match(values[0], /1,253,468\.20/)
          assert.equal(values[1], '62.8%')
          assert.equal(values[2], '0')
          assert.equal(values[3], '—')
        }
        if (id === 'codex-chip') {
          const option = page.getByRole('checkbox', { name: '软件' })
          assert.ok(await option.isChecked())
          await option.press('Space')
          assert.ok(!(await option.isChecked()))
          assert.ok(await page.getByRole('checkbox', { name: '已归档' }).isDisabled())
        }
        if (id === 'codex-toolbar') {
          const toolbar = page.getByRole('toolbar', { name: '收益区间操作' })
          await toolbar.getByRole('button', { name: '近一月' }).press('ArrowRight')
          await toolbar.getByRole('button', { name: '近一季' }).and(page.locator(':focus')).waitFor({ timeout: 4000 })
          await page.keyboard.press('Enter')
          assert.equal(await page.getByLabel('当前区间').textContent(), '近一季')
        }
        if (id === 'codex-fieldset') {
          const fields = page.getByRole('group', { name: '回测配置' })
          const input = fields.getByRole('textbox', { name: '策略名称' })
          await input.fill('策略草稿')
          await page.getByRole('checkbox', { name: '锁定参数' }).click()
          assert.ok(await input.isDisabled())
          await page.getByRole('checkbox', { name: '锁定参数' }).click()
          assert.equal(await input.inputValue(), '策略草稿')
        }
        if (id === 'codex-pill') {
          const remove = page.getByRole('button', { name: '移除等权基准' })
          await remove.press('Enter')
          await remove.waitFor({ state: 'hidden', timeout: 4000 })
          assert.equal(await page.getByRole('button', { name: '移除低波动' }).count(), 1)
        }
        if (id === 'codex-pills-input') {
          const input = page.getByRole('textbox', { name: '研究关键词' })
          await input.fill('行业轮动')
          await input.press('Enter')
          const added = page.getByRole('button', { name: '移除行业轮动' })
          await added.waitFor({ timeout: 4000 })
          await input.press('Backspace')
          await added.waitFor({ state: 'hidden', timeout: 4000 })
          await page.getByRole('button', { name: '移除低波动' }).click()
          await input.and(page.locator(':focus')).waitFor({ timeout: 4000 })
        }
        if (id === 'codex-combobox-popover') {
          const trigger = page.getByRole('button', { name: '切换对照基准' })
          const input = page.getByPlaceholder('搜索基准')
          await trigger.press('Enter')
          await input.and(page.locator(':focus')).waitFor({ timeout: 4000 })
          await input.fill('500')
          await page.getByRole('option', { name: '中证 500' }).waitFor({ timeout: 4000 })
          await input.press('ArrowDown')
          await input.press('Enter')
          await input.waitFor({ state: 'hidden', timeout: 4000 })
          assert.equal(await page.getByLabel('基准代码').textContent(), 'CSI500')
          await trigger.and(page.locator(':focus')).waitFor({ timeout: 4000 })
          await trigger.press('Enter')
          await input.waitFor({ timeout: 4000 })
          await input.press('Escape')
          await input.waitFor({ state: 'hidden', timeout: 4000 })
        }
        if (id === 'codex-scroll-area') {
          const region = page.getByRole('region', { name: '研究运行日志' })
          const viewport = () => region.evaluate(el => ({ width: el.clientWidth, height: el.clientHeight, scrollTop: el.scrollTop }))
          const before = await viewport()
          assert.equal(await region.getAttribute('tabindex'), null)
          await page.getByRole('button', { name: '展开日志' }).click()
          await region.and(page.locator('[tabindex="0"]')).waitFor()
          await region.press('End')
          await page.waitForFunction(() => {
            const el = document.querySelector('[aria-label="研究运行日志"]')
            return el.scrollTop > 0 && el.scrollHeight - el.clientHeight - el.scrollTop <= 1
          })
          const expanded = await viewport()
          assert.deepEqual([expanded.width, expanded.height], [before.width, before.height])
          await page.getByRole('button', { name: '查看摘要' }).click()
          await region.and(page.locator(':not([tabindex])')).waitFor()
          assert.deepEqual(await viewport(), before)
        }
        if (id === 'codex-scroller') {
          await page.emulateMedia({ reducedMotion: 'reduce' })
          const region = page.getByRole('region', { name: '研究策略' })
          const next = page.getByRole('button', { name: '向后滚动' })
          const previous = page.getByRole('button', { name: '向前滚动' })
          const edges = () => region.evaluate(el => ({ start: el.scrollLeft <= 1, end: el.scrollWidth - el.clientWidth - el.scrollLeft <= 1 }))
          const width = await region.evaluate(el => el.clientWidth)
          assert.equal(await previous.getAttribute('aria-disabled'), 'true')
          await next.and(page.locator('[aria-disabled="false"]')).waitFor()
          await next.press('Enter')
          await page.waitForFunction(() => document.querySelector('[aria-label="研究策略"]').scrollLeft > 0)
          while (!(await edges()).end) await next.click()
          await next.and(page.locator('[aria-disabled="true"]:focus')).waitFor()
          assert.equal(await region.evaluate(el => el.clientWidth), width)
          await region.press('ArrowLeft')
          await next.and(page.locator('[aria-disabled="false"]')).waitFor()
          await page.getByRole('button', { name: '防御组合' }).click()
          assert.equal(await page.getByLabel('选中策略').textContent(), '防御组合')
          while (!(await edges()).start) await previous.click()
          await previous.and(page.locator('[aria-disabled="true"]')).waitFor()
          await page.emulateMedia({ reducedMotion: null })
        }
        if (id === 'codex-data-list') {
          const list = page.locator('dl[aria-label="回测冻结参数"]')
          const terms = await list.locator('dt').allTextContents()
          const values = await list.locator('dd').allTextContents()
          assert.equal(terms.length, values.length)
          assert.equal(values[terms.indexOf('单边费用（bp）')], '0')
          assert.equal(await list.locator('dd code').textContent(), 'market-daily-2026-11-28')
        }
        if (id === 'codex-tags-input') {
          const input = page.getByRole('combobox', { name: '策略标签' })
          await input.fill('动')
          await page.getByRole('option', { name: '动量' }).waitFor()
          await input.press('ArrowDown')
          await input.dispatchEvent('compositionstart', { data: '' })
          await input.press('Enter')
          assert.equal(await input.inputValue(), '动')
          await input.dispatchEvent('compositionend', { data: '动' })
          await input.press('Enter')
          await page.getByRole('button', { name: '移除动量' }).waitFor()
          assert.equal(await input.inputValue(), '')
          await input.fill('新策略')
          await input.press('Enter')
          await page.getByRole('button', { name: '移除新策略' }).waitFor()
          await input.press('Backspace')
          await page.getByRole('button', { name: '移除新策略' }).waitFor({ state: 'hidden' })
        }
        if (id === 'codex-tags-input-example-1') {
          const input = page.getByRole('combobox', { name: '研究关键词' })
          await input.evaluate(element => {
            const clipboard = new DataTransfer()
            clipboard.setData('text/plain', '资金流，流动性; 成交量\nETF,etf')
            element.dispatchEvent(new ClipboardEvent('paste', { clipboardData: clipboard, bubbles: true, cancelable: true }))
          })
          const result = page.getByLabel('已保存关键词')
          assert.equal(await result.textContent(), '流动性、资金流、成交量、ETF')
          await page.getByRole('button', { name: '移除资金流' }).click()
          assert.equal(await result.textContent(), '流动性、成交量、ETF')
          assert.ok(await input.evaluate(element => element === document.activeElement))
        }
        if (id === 'codex-progress') {
          const progress = page.getByRole('progressbar', { name: '成交记录导入' })
          assert.equal(await progress.getAttribute('value'), '0')
          await page.getByRole('button', { name: '导入下一批' }).click()
          assert.equal(await progress.getAttribute('aria-valuetext'), '16 / 80 条')
          assert.equal(await progress.getAttribute('max'), '80')
          await page.getByRole('button', { name: '重置' }).click()
          assert.equal(await progress.getAttribute('value'), '0')
        }
        if (id === 'codex-loading-overlay') {
          const input = page.getByRole('textbox', { name: '收益对照基准' })
          await input.fill('上证 50')
          await page.getByRole('button', { name: '模拟回测' }).click()
          await page.getByRole('status').filter({ hasText: '正在回测' }).waitFor()
          assert.equal(await page.locator('[aria-busy="true"][inert]').count(), 1)
          assert.ok(await page.locator('[inert] input').evaluate(element => {
            element.focus()
            return document.activeElement !== element
          }), 'The overlay blocks focus on the background form')
          await page.getByRole('button', { name: '结束模拟' }).click()
          assert.equal(await input.inputValue(), '上证 50')
        }
        if (id === 'codex-breadcrumbs') {
          const path = page.getByRole('navigation', { name: '策略报告路径' })
          assert.equal(await path.getByRole('listitem').count(), 3)
          assert.equal(await path.getByRole('link', { name: '策略' }).getAttribute('href'), '/research/strategies')
          assert.equal(await path.locator('[aria-current="page"]').textContent(), '轮动策略报告')
        }
        if (id === 'codex-tree-select') {
          const trigger = page.getByRole('button', { name: '行业与标的 请选择' })
          await trigger.press('Enter')
          const tree = page.getByRole('treegrid', { name: '行业与标的' })
          await tree.waitFor()
          const branch = tree.getByRole('row', { name: '软件', exact: true })
          await branch.press('ArrowRight')
          const leaf = tree.getByRole('row', { name: '星河软件' })
          await leaf.waitFor()
          await branch.press('ArrowDown')
          assert.equal(await leaf.getAttribute('aria-current'), null)
          assert.equal(await trigger.getAttribute('aria-expanded'), 'true')
          await page.keyboard.press('Enter')
          const selected = page.getByRole('button', { name: '行业与标的 软件 / 星河软件' })
          await selected.and(page.locator(':focus')).waitFor()
          await page.getByRole('button', { name: '清空行业与标的' }).click()
          await trigger.waitFor()
          await trigger.press('Enter')
          await page.keyboard.press('Escape')
          await tree.waitFor({ state: 'hidden' })
        }
        if (id === 'codex-cascader') {
          const trigger = page.getByRole('button', { name: '逐级筛选标的 请选择' })
          await trigger.press('Enter')
          await page.getByRole('button', { name: 'A股', exact: true }).and(page.locator(':focus')).waitFor({ timeout: 4000 })
          await page.keyboard.press('Enter')
          await page.getByRole('button', { name: '软件', exact: true }).waitFor({ timeout: 4000 })
          await page.getByRole('button', { name: /返回/ }).click()
          await page.getByRole('button', { name: 'ETF', exact: true }).click()
          await page.getByRole('button', { name: '沪深 300 ETF', exact: true }).and(page.locator(':focus')).waitFor({ timeout: 4000 })
          await page.keyboard.press('Enter')
          await page.getByRole('button', { name: '逐级筛选标的 ETF / 沪深 300 ETF' })
            .and(page.locator('[aria-expanded="false"]:focus')).waitFor()
        }
        if (id === 'codex-splitter') {
          const handle = page.getByRole('separator', { name: '标的列表宽度' })
          assert.equal(await handle.getAttribute('aria-valuenow'), '38')
          await handle.press('ArrowRight')
          assert.equal(await handle.getAttribute('aria-valuenow'), '39')
          await handle.press('Home')
          assert.equal(await handle.getAttribute('aria-valuenow'), '25')
          const box = await handle.boundingBox()
          await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
          await page.mouse.down()
          await page.mouse.move(box.x + box.width / 2 + 80, box.y + box.height / 2, { steps: 4 })
          await page.mouse.up()
          assert.ok(Number(await handle.getAttribute('aria-valuenow')) > 25)
          await handle.press('End')
          assert.equal(await handle.getAttribute('aria-valuenow'), '70')
        }
        if (id === 'codex-autocomplete') {
          const input = page.getByRole('combobox', { name: '筛选标的' })
          const account = page.getByRole('button', { name: /^账户/ })
          const rows = page.getByRole('table', { name: '持仓' }).locator('tbody')
          await account.click()
          await page.getByRole('menuitemradio', { name: '主账户', exact: true }).click()
          await account.and(page.locator(':focus')).waitFor()
          await input.fill('星')
          await page.getByRole('option', { name: '星河科技 · XH' }).waitFor()
          await input.press('ArrowDown')
          await input.press('Escape')
          await page.getByRole('listbox').waitFor({ state: 'hidden' })
          assert.equal(await input.inputValue(), '星')
          await input.press('ArrowDown')
          await input.press('Enter')
          assert.equal(await input.inputValue(), 'XH')
          await page.getByRole('listbox').waitFor({ state: 'hidden' })
          await input.press('ArrowDown')
          await page.getByRole('option', { name: '星河科技 · XH' }).waitFor()
          await input.press('Escape')
          await page.getByRole('listbox').waitFor({ state: 'hidden' })
          assert.equal(await input.inputValue(), 'XH')
          assert.doesNotMatch(await rows.innerText(), /松岭能源|海舟制造/)
          await page.getByRole('button', { name: '清空搜索' }).click()
          assert.match(await account.innerText(), /主账户/)
          assert.match(await rows.innerText(), /松岭能源/)
          assert.doesNotMatch(await rows.innerText(), /海舟制造/)
        }
        if (id === 'codex-autocomplete-example-1' || id === 'codex-strategy-list') {
          const input = page.getByRole('combobox', { name: '搜索策略' })
          const suggestion = id === 'codex-strategy-list' ? '均衡组合' : '质量与动量'
          const prefix = suggestion.slice(0, 1)
          await input.fill(prefix)
          await page.getByRole('option', { name: suggestion }).waitFor()
          await input.press('ArrowDown')
          assert.ok(await input.getAttribute('aria-activedescendant'))
          await input.dispatchEvent('compositionstart', { data: '' })
          await input.press('Enter')
          assert.equal(await input.inputValue(), prefix, 'Enter during composition preserves input')
          await input.dispatchEvent('compositionend', { data: prefix })
          await input.press('Enter')
          assert.equal(await input.inputValue(), suggestion)
          await input.fill('任意文本')
          await input.press('Tab')
          assert.equal(await input.inputValue(), '任意文本')
          await input.fill(prefix)
          await page.getByRole('option', { name: suggestion }).waitFor()
          await input.press('ArrowDown')
          await input.press('Tab')
          assert.equal(await input.inputValue(), prefix)
          if (id === 'codex-autocomplete-example-1') {
            await input.fill('')
            await input.focus()
            const ime = await page.context().newCDPSession(page)
            try {
              await ime.send('Input.imeSetComposition', { text: '质量', selectionStart: 2, selectionEnd: 2 })
              assert.equal(await input.inputValue(), '质量')
              await input.press('Enter')
              assert.equal(await input.inputValue(), '质量')
              await ime.send('Input.insertText', { text: '质量' })
              assert.equal(await input.inputValue(), '质量')
            } finally {
              await ime.detach()
            }
          }
        }
        if (id === 'codex-date-picker-input') {
          const start = page.getByRole('textbox', { name: '开始日期' })
          const end = page.getByRole('textbox', { name: '结束日期' })
          await start.fill('2026-02-30')
          await start.press('Enter')
          await page.getByRole('alert').getByText(/有效日期/).waitFor()
          await start.press('Escape')
          assert.equal(await start.inputValue(), '2026-03-02')
          const trigger = page.getByRole('button', { name: '打开日历' })
          await trigger.press('Enter')
          const calendar = page.getByRole('dialog', { name: '日期范围' })
          await calendar.getByRole('button', { name: /2026年3月10日/ }).click()
          await page.keyboard.press('ArrowRight')
          await page.keyboard.press('Enter')
          await calendar.waitFor({ state: 'hidden' })
          assert.equal(await start.inputValue(), '2026-03-10')
          assert.equal(await end.inputValue(), '2026-03-11')
          await trigger.and(page.locator(':focus')).waitFor({ timeout: 2000 })
        }
        if (id === 'codex-strategy-report') {
          const start = page.getByRole('textbox', { name: '开始日期' })
          const end = page.getByRole('textbox', { name: '结束日期' })
          const nav = page.getByRole('slider', { name: '策略与基准净值查值' })
          const ledger = page.getByLabel('账本日期', { exact: true }).locator('option')
          const periods = page.getByRole('table', { name: '区间收益报表' }).getByRole('button')
          const days = await ledger.allTextContents()
          await page.getByRole('button', { name: '日', exact: true }).click()
          const initial = await periods.allTextContents()
          const clear = page.getByRole('button', { name: '清空日期范围' })
          await start.fill('2026-03-03')
          await end.fill('2026-03-06')
          assert.equal(await nav.getAttribute('aria-valuemax'), '3')
          assert.deepEqual(await ledger.allTextContents(), days.slice(1, 5))
          assert.deepEqual(await periods.allTextContents(), days.slice(1, 5))
          await clear.click()
          await nav.scrollIntoViewIfNeeded()
          const box = await nav.boundingBox(), y = box.y + box.height / 2
          await page.mouse.move(box.x + box.width * .25, y)
          await page.mouse.down()
          await page.mouse.move(box.x + box.width * .72, y, { steps: 6 })
          await page.mouse.up()
          const from = await start.inputValue(), to = await end.inputValue()
          assert(from && to && from < to)
          const expected = days.filter(d => from <= d && d <= to)
          assert(expected.length < days.length)
          assert.equal(Number(await nav.getAttribute('aria-valuemax')), expected.length - 1)
          assert.deepEqual(await ledger.allTextContents(), expected)
          assert.deepEqual(await periods.allTextContents(), initial.filter(d => from <= d && d <= to))
          await start.fill('2026-03-07')
          await end.fill('2026-03-08')
          assert.equal(await nav.count(), 0)
          assert.equal(await ledger.count(), 0)
          assert.equal(await periods.count(), 0)
          await clear.click()
          assert.deepEqual(await ledger.allTextContents(), days)
          assert.deepEqual(await periods.allTextContents(), initial)
          assert.equal(Number(await nav.getAttribute('aria-valuemax')), days.length - 1)
          assert.equal(await start.inputValue(), '')
          await start.fill('2026-02-01')
          await end.fill(days[0])
          await end.press('Enter')
          await page.getByRole('alert').getByText(/不能早于/).waitFor()
          assert.equal(await ledger.count(), days.length)
        }
        if (id === 'codex-combobox') {
          const input = page.getByRole('combobox', { name: '查找策略' })
          await input.focus()
          await page.getByRole('option', { name: '已归档策略' }).waitFor()
          assert.equal(await page.getByRole('option', { name: '已归档策略' }).getAttribute('aria-disabled'), 'true')
          await input.fill('ETF')
          await input.press('ArrowDown')
          await input.press('Enter')
          assert.equal(await input.inputValue(), 'ETF 相对强弱')
          await input.fill('不存在')
          await page.getByText('无匹配选项').waitFor()
          await input.press('Escape')
          await page.getByRole('listbox').waitFor({ state: 'hidden' })
          assert.equal(await input.inputValue(), 'ETF 相对强弱')
        }
        if (id === 'codex-multi-select' || id === 'codex-multi-select-example-1') {
          const input = page.getByRole('combobox', { name: '行业筛选' })
          await input.fill('制造')
          await input.press('ArrowDown')
          await input.press('Enter')
          await input.fill('不存在')
          await page.getByText('无匹配选项').waitFor()
          await input.fill('')
          for (const name of ['软件', '制造']) {
            const option = page.getByRole('option', { name, exact: true })
            await option.waitFor()
            assert.equal(await option.getAttribute('aria-selected'), 'true')
          }
          await input.press('Escape')
          await page.getByRole('listbox').waitFor({ state: 'hidden' })
          await page.getByRole('button', { name: '移除软件' }).press('Enter')
          await input.press('Escape')
          await page.getByRole('listbox').waitFor({ state: 'hidden' })
          assert.equal(await page.getByRole('button', { name: '移除软件' }).count(), 0)
          assert.equal(await page.getByRole('button', { name: '移除制造' }).count(), 1)
          if (id.endsWith('example-1')) {
            assert.equal(await page.getByRole('table', { name: '营收增长' }).getByRole('rowheader').count(), 2)
          }
        }
        if (id === 'codex-select') {
          await page.getByRole('button', { name: /统计周期.*本周/ }).click()
          await page.getByRole('menuitemradio', { name: '本月' }).click()
          await page.getByRole('button', { name: /统计周期.*本月/ }).waitFor()
        }
        if (id === 'codex-table') {
          const table = page.getByRole('table', { name: '持仓明细' })
          assert.equal(await table.getByRole('rowheader').count(), 2)
          assert.match(await table.innerText(), /3700\.00 元/)
        }
        if (id === 'codex-pagination') {
          const nav = page.getByRole('navigation', { name: '分页' })
          assert.ok(await nav.getByRole('button', { name: '上一页' }).isDisabled())
          await nav.getByRole('button', { name: '下一页' }).press('Enter')
          assert.equal(await nav.locator('[aria-current="page"]').innerText(), '2')
          await nav.getByRole('button', { name: '第 12 页' }).click()
          assert.ok(await nav.getByRole('button', { name: '下一页' }).isDisabled())
        }
        if (id === 'codex-pagination-example-1') {
          const table = page.getByRole('table', { name: '成交记录' })
          await page.getByRole('button', { name: '下一页' }).click()
          assert.equal(await table.getByRole('rowheader').allTextContents().then(cells => cells.join()), '13:20')
          await page.getByRole('button', { name: /^交易方向/ }).click()
          await page.getByRole('menuitemradio', { name: '卖出', exact: true }).click()
          assert.equal(await page.locator('[aria-current="page"]').innerText(), '1')
          assert.match(await table.innerText(), /北辰装备/)
          assert.ok(await page.getByRole('button', { name: '下一页' }).isDisabled())
        }
        if (id === 'codex-scatter-chart') {
          const chart = page.getByRole('article', { name: '估值与营收增长', exact: true })
          const plot = chart.getByRole('slider')
          const marks = await plot.locator('svg g > circle:last-child').evaluateAll(nodes =>
            nodes.map(node => ({ color: getComputedStyle(node).fill, radius: node.r.baseVal.value })))
          assert.equal(marks.length, 6)
          assert.equal(new Set(marks.map(point => point.color)).size, 3)
          assert.equal(marks[2].color, marks[3].color)
          assert.ok(Math.abs((marks[3].radius / marks[2].radius) ** 2 - 85 / 280) < 0.01)
          await plot.press('Home')
          for (let i = 0; i < 3; i++) await plot.press('ArrowRight')
          assert.match(await plot.getAttribute('aria-valuetext'), /北辰装备 · 制造，市盈率 12倍，营收增长率 -5%，市值 85亿元/)
          await chart.getByRole('button', { name: '查看数据表' }).click()
          assert.equal(await chart.locator('tbody tr').count(), 6)
          const risk = page.getByRole('article', { name: '风险收益散点', exact: true })
          assert.match(await risk.getByRole('slider').getAttribute('aria-valuetext'), /年化波动率 16.4%，年化收益率 12.6%/)
        }
        if (id === 'codex-dialog') {
          await page.getByRole('button', { name: '查看说明' }).click()
          await page.getByRole('dialog', { name: '项目说明' }).waitFor()
          await page.keyboard.press('Escape')
          await page.getByRole('dialog').waitFor({ state: 'hidden' })
        }
        if (id === 'codex-file-upload-list') {
          await page.locator('input[type=file]').setInputFiles({ name: 'sample.csv', mimeType: 'text/csv', buffer: Buffer.from('a,b\n1,2') })
          const uploaded = page.getByRole('list', { name: '文件上传列表' }).locator('[data-status=ready]')
          await uploaded.getByText('sample.csv').waitFor()
          assert.match(await uploaded.innerText(), /7 B/)
          await uploaded.getByRole('button', { name: '移除附件 sample.csv' }).press('Enter')
          await uploaded.waitFor({ state: 'hidden' })
        }
        if (id === 'codex-attachments') {
          const progress = page.getByRole('progressbar', { name: '上传 样本.csv' })
          assert.equal(await progress.getAttribute('value'), '36')
          await page.getByText('网络连接中断').waitFor()
          await page.getByRole('button', { name: '重试上传 草图.png' }).press('Enter')
          await page.getByText('已请求重试 草图.png').waitFor()
          await page.getByRole('button', { name: '移除附件 草图.png' }).press('Enter')
          await page.getByText('网络连接中断').waitFor({ state: 'hidden' })
        }
        if (id === 'codex-textarea') {
          const field = page.getByRole('textbox', { name: '说明' })
          await field.fill('1\n2\n3\n4\n5\n6')
          const tall = await field.evaluate(el => el.offsetHeight)
          assert.ok(await field.evaluate(el => el.scrollHeight > el.clientHeight))
          await page.getByText('11 / 120').waitFor()
          await field.fill('短')
          await page.getByText('1 / 120').waitFor()
          assert.ok(await field.evaluate(el => el.offsetHeight) < tall)
          await page.getByText('交接备注').waitFor()
        }
        if (id === 'codex-breadcrumbs-example-1') {
          const trigger = page.getByRole('button', { name: '更多路径' })
          await trigger.press('Enter')
          const item = page.getByRole('menuitem', { name: '策略' })
          await item.press('Enter')
          assert.equal(await page.locator('output').innerText(), '策略')
          await trigger.and(page.locator(':focus')).waitFor()
        }
        await checkInteractions(page, id)
        await checkResponsiveExamples(page, id)
        await checkPhaseTwoToFour(page, id)
      } catch (error) {
        errors.push(String(error))
      } finally {
        page.off('pageerror', onError)
      }
      report.browser.push({ id, passed: errors.length === 0, ...(errors.length ? { errors } : {}) })
      if (errors.length) console.error(id, errors)
    }
    assert(report.browser.every(result => result.passed), 'Browser mount or interaction failed')
  }
  console.log(`${ids.size} gallery snippets passed strict TypeScript and Vite production build${browserCheck ? ' and browser checks' : ''}.`)
} catch (error) {
  report.error = String(error)
  throw error
} finally {
  await browser?.close()
  if (server) await server.close()
  await fs.mkdir(path.dirname(reportPath), { recursive: true })
  await fs.writeFile(reportPath, JSON.stringify(report, null, 2) + '\n')
  console.log(reportPath)
  await fs.rm(host, { recursive: true, force: true })
}
