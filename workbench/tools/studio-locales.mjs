import assert from 'node:assert/strict'

const examples = ['chat', 'charts', 'editor']
const templates = ['desktop', 'session', 'review', 'settings', 'stocks', 'board', 'portfolio', 'research']
const panels = {
  research: ['Report', 'Parameters', 'Compare strategies', 'Research rounds'],
  portfolio: ['Stock P&L', 'Trades', 'Asset value', 'Week', 'Month', 'Year'],
  settings: ['Appearance', 'Notifications'],
}

// Only these fixtures have entirely Studio-owned copy. Real caller data may be in any language.
async function chineseText(page) {
  return page.locator('body').evaluate(body => {
    const labels = [...body.querySelectorAll('[aria-label],[title],[placeholder],[aria-description]')]
      .flatMap(node => ['aria-label', 'title', 'placeholder', 'aria-description'].map(key => node.getAttribute(key)))
    return [...new Set([...body.innerText.split('\n'), ...labels].filter(s => s && /[\u3400-\u9fff]/.test(s)))]
  })
}

export async function checkLocales(page, origin, engine, width) {
  const views = engine === 'chromium' ? [...examples, ...templates] : examples
  for (const view of views) {
    const label = [engine, width, view].join(' ')
    await page.goto(origin + '/locales.html?view=' + view)
    const root = page.locator('#localized')
    await root.locator(':scope > *').first().waitFor({state:'attached'})
    const check = async () => {
      const untranslated = await chineseText(page)
      assert.deepEqual(untranslated, [], label + ' untranslated ' + untranslated.slice(0,5).join(', '))
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      assert.ok(overflow <= 1, label + ' overflows the page by ' + overflow + 'px')
    }
    await check()
    const editor = root.locator('[contenteditable=true]').first()
    if (view === 'editor') {
      await editor.focus()
      await page.keyboard.type('Draft')
    }
    if (view === 'board') await root.getByText('3M', {exact:true}).first().click()
    const toggle = page.locator('#switch-language')
    await toggle.click()
    await page.locator('main [lang="zh-CN"]').first().waitFor()
    assert.ok((await chineseText(page)).length, label + ' did not switch to Chinese')
    await toggle.click()
    await page.locator('main [lang="en-US"]').first().waitFor()
    await check()
    if (view === 'editor') {
      assert.equal(await editor.textContent(), 'Draft')
      await editor.focus()
      await page.keyboard.press('ControlOrMeta+z')
      assert.equal(await editor.textContent(), '')
      assert.equal(await editor.getAttribute('aria-label'), 'Task description')
    }
    if (view === 'board') {
      assert.equal(await root.getByRole('button', {name:'3M', exact:true}).getAttribute('aria-pressed'), 'true')
    }
    if (view === 'chat') {
      await root.getByText('Remove conversation', {exact:true}).click()
      await page.getByText('Delete chat?', {exact:true}).waitFor()
      await check()
      await page.keyboard.press('Escape')
    }
    for (const name of panels[view] ?? []) {
      await root.getByText(name, {exact:true}).first().click()
      await check()
    }
  }
}

export async function checkPacks(page, origin) {
  await page.goto(origin + '/packs.html')
  const button = name => page.getByRole('button', {name, exact:true})
  const editor = page.locator('[contenteditable=true]').first()
  const calendar = name => page.getByRole('grid', {name,exact:true})
  await button('Continuer').click()
  await page.locator('#override').getByRole('button', {name:'Custom'}).waitFor()
  await page.locator('#isolated').getByRole('button', {name:'下一页'}).waitFor()
  await calendar('Calendrier').waitFor()
  assert.equal(await editor.getAttribute('aria-label'), 'Consigne')
  assert.equal(await page.locator('#number').textContent(), new Intl.NumberFormat('fr-CA').format(12345.6))
  await button('Ouvrir Date').click()
  await page.locator('#portal').getByRole('button', {name:'Mois précédent'}).waitFor()
  await page.keyboard.press('Escape')
  // Radix restores focus asynchronously. Start typing after it returns to the trigger.
  await button('Ouvrir Date').and(page.locator(':focus')).waitFor()
  await editor.focus()
  await page.keyboard.type('Bonjour')
  assert.equal(await editor.textContent(), 'Bonjour')
  for (const [tag, label, next, chart] of [
    ['fr-FR','Description','Suivante','Calendrier'],
    ['ja-JP','タスクの説明','次のページ','カレンダーヒートマップ'],
    ['zh-CN','任务内容','下一页','日历热图'],
    ['fr-CA','Consigne','Continuer','Calendrier'],
  ]) {
    await button(tag).click()
    await calendar(chart).waitFor()
    const nav = page.locator('nav').first()
    await nav.getByRole('button', {name:next, exact:true}).waitFor()
    assert.equal(await nav.locator('[aria-current=page]').textContent(),'2')
    assert.equal(await editor.getAttribute('aria-label'), label)
    assert.equal(await editor.textContent(),'Bonjour')
  }
  await editor.focus()
  await page.keyboard.press('ControlOrMeta+z')
  assert.equal(await editor.textContent(), '')
}
