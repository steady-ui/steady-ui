import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { workbench } from './source-utils.mjs'

const baselineDir = path.join(workbench, 'quality/studio-visuals')
const targets = ['fields', 'dates', 'filters', 'table', 'grid', 'files', 'actions', 'navigation', 'feedback', 'progress', 'details', 'metrics', 'goals', 'conversation']

export async function saveBaselines(out, report) {
  assert.equal(Object.keys(report).length, targets.length * 4)
  await fs.mkdir(baselineDir,{recursive:true})
  for (const key of Object.keys(report)) {
    const filename = key + '.png'
    await fs.copyFile(path.join(out,filename),path.join(baselineDir,filename))
  }
}

export function compareImages(before, after) {
  const a = PNG.sync.read(before)
  const b = PNG.sync.read(after)
  const {width, height} = b
  if (a.width !== width || a.height !== height) {
    return { error: 'Size changed from ' + a.width + 'x' + a.height + ' to ' + width + 'x' + height }
  }
  const delta = new PNG({width,height})
  const pixels = pixelmatch(a.data,b.data,delta.data,width,height,{threshold:0.16})
  // Ignore small antialiasing differences. Never rescale a changed layout to fit the reference.
  const limit = Math.floor(width * height * 0.003)
  return {pixels, limit, ...(pixels > limit ? {error:pixels + ' changed pixels', diff:PNG.sync.write(delta)} : {})}
}

export async function inspectSamples(page, origin, out, width, engine, report, update, axePath) {
  await page.clock.setFixedTime(new Date('2026-02-05T12:00:00Z'))
  const sample = name => page.locator('[data-sample="' + name + '"]')
  const failures = []
  for (const theme of ['light','dark']) {
    await page.goto(origin + '/studio.html?theme=' + theme)
    await page.locator('main [lang="en-US"][data-theme="' + theme + '"]').waitFor()
    await page.evaluate(async () => {
      await Promise.all([400,500,600].map(weight => document.fonts.load(weight + ' 14px Inter')))
      await document.fonts.ready
    })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, engine + ' document overflow')
    if (engine === 'chromium') {
      await page.addScriptTag({path: axePath})
      const violations = await page.evaluate(async () => {
        const audit = await window.axe.run({include: ['[data-sample]']})
        return audit.violations.map(rule => [rule.id, rule.nodes.map(node => [node.target, node.failureSummary])])
      })
      for (const issue of violations) failures.push(theme + ' ' + JSON.stringify(issue))
    }
    for (const id of targets) {
      const item = sample(id)
      assert.equal(await item.count(), 1)
      const overflow = await item.evaluate(node => node.scrollWidth - node.clientWidth)
      assert.ok(overflow <= 1, id + ' overflow ' + overflow + 'px')
      assert.doesNotMatch(await item.innerText(), /[\u4e00-\u9fff]/, id + ' has untranslated text')
      if (engine !== 'chromium') continue
      const key = [id,width,theme].join('-')
      const filename = key + '.png'
      const actual = await item.screenshot({animations:'disabled', caret:'hide'})
      await fs.writeFile(path.join(out,filename),actual)
      if (update) {
        report[key] = {updated:true}
        continue
      }
      const expected = await fs.readFile(path.join(baselineDir,filename))
      const {diff,...result} = compareImages(expected,actual)
      report[key] = result
      if (result.error) {
        failures.push(key + ' ' + result.error)
        if (diff) await fs.writeFile(path.join(out,key+'-diff.png'),diff)
      }
    }
  }
  assert.deepEqual(failures, [], 'Visual changes ' + failures.join(', '))
  const table = sample('table')
  const grid = sample('grid')
  const byButton = (scope,name) => scope.getByRole('button',{name,exact:true})
  const language = byButton(page,'Language')
  const en = () => page.locator('[lang="en-US"]').first().waitFor()
  await page.getByText('$1,250.00 · 12/31/2025', {exact:true}).waitFor()
  await table.getByRole('checkbox',{name:'Select A',exact:true}).click()
  await byButton(table,'Advance').click()
  await byButton(table,'Manage columns').click()
  const manager = page.getByRole('dialog',{name:'Visibility and order'})
  await manager.waitFor()
  await byButton(manager,'Reset columns').waitFor()
  await page.keyboard.press('Escape')
  await manager.waitFor({state:'hidden'})
  await grid.getByLabel('Search table').fill('Alpha')
  await grid.getByText('Rows: 1',{exact:true}).waitFor()
  await language.click()
  await table.getByRole('button',{name:'下一页'}).waitFor()
  assert.ok(await table.getByRole('checkbox',{name:'选择 A',exact:true}).isChecked())
  assert.equal(await table.locator('[aria-current="page"]').textContent(),'2')
  assert.equal(await grid.getByLabel('搜索表格').inputValue(),'Alpha')
  await sample('files').getByText('上传失败',{exact:true}).waitFor()
  await language.click()
  await en()
  await byButton(table,'Advance').waitFor()
  await byButton(sample('dates'),'Open Date calendar').click()
  await byButton(page,'Previous month').waitFor()
  await page.getByText('September 2026',{exact:true}).waitFor()
  await page.keyboard.press('Escape')
  const popup = page.locator('#portal [role="dialog"]')
  await popup.waitFor({state:'hidden'})
  for (const [period, navigation] of [
    ['Month 2026-03','Previous year'], ['Quarter 2026-Q2','Next year'],
    ['Year 2026','Previous decade'], ['Week 2026-W10','Next month'],
  ]) {
    await byButton(page.locator('#periods'),period).click()
    await byButton(popup,navigation).waitFor()
    await page.keyboard.press('Escape')
    await popup.waitFor({state:'hidden'})
  }
  const start = sample('dates').getByLabel('Start date',{exact:true})
  await start.fill('2026-04-15')
  await start.press('Enter')
  await page.getByText('End date cannot precede start date',{exact:true}).waitFor()
  await sample('files').locator('input[type="file"]').setInputFiles({name:'invalid.txt',mimeType:'text/plain',buffer:Buffer.from('fixture')})
  await sample('files').getByText('Unsupported file type',{exact:true}).waitFor()
  await language.click()
  await sample('files').getByText('文件类型不受支持',{exact:true}).waitFor()
}
