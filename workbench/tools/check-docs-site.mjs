import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchTestBrowser } from './test-browser.mjs'

const toolsDir = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(toolsDir, '../..')
const distDir = path.join(repoRoot, 'site/dist')
const shotDir = process.env.DOCS_SHOT_DIR || ''

// 1. Static SEO, link integrity & leak checks across all generated HTML pages
const allFiles = (await fs.readdir(distDir, { recursive: true })).map((f) => String(f).split(path.sep).join('/'))
const htmlFiles = allFiles.filter((f) => f.endsWith('.html'))
assert.ok(htmlFiles.length >= 235, `Expected >=235 HTML pages, got ${htmlFiles.length}`)

for (const required of ['llms.txt', 'llms-full.txt', 'sitemap.xml', 'robots.txt', 'search-index.json', '.nojekyll', 'assets/og-image.png', 'assets/docs.css', 'assets/docs.js']) {
  assert.ok(allFiles.includes(required), `Missing required artifact: ${required}`)
}

const existingSet = new Set(allFiles)
const brokenLinks = []
const titles = new Set()
const leakRe = /\/Users\/[a-z0-9._-]+\/|C:\\Users\\|\.env\.mirror/i
for (const file of htmlFiles) {
  const html = await fs.readFile(path.join(distDir, file), 'utf8')
  assert.doesNotMatch(html, leakRe, `Internal string leaked in ${file}`)
  const titleMatch = html.match(/<title>([^<]+)<\/title>/)
  assert.ok(titleMatch, `Missing <title> in ${file}`)
  titles.add(titleMatch[1])
  assert.match(html, /<meta name="description" content="[^"]+"/, `Missing meta description in ${file}`)
  assert.match(html, /<link rel="canonical" href="https:\/\/[^"]+"/, `Missing canonical in ${file}`)
  for (const m of html.matchAll(/\b(?:href|src)="(\/[^"#?]*)"/g)) {
    const target = m[1].replace(/^\/+/, '')
    const candidate = target === '' ? 'index.html' : target.endsWith('/') ? target + 'index.html' : target
    if (!existingSet.has(candidate)) brokenLinks.push(`${file} -> ${m[1]}`)
  }
}
assert.deepEqual(brokenLinks, [], 'Broken internal links:\n' + brokenLinks.slice(0, 10).join('\n'))
assert.equal(titles.size, htmlFiles.length, 'Every HTML page should have a unique <title>')
const llmsText = await fs.readFile(path.join(distDir, 'llms.txt'), 'utf8')
const llmsFull = await fs.readFile(path.join(distDir, 'llms-full.txt'), 'utf8')
assert.doesNotMatch(llmsText, leakRe, 'Leak in llms.txt')
assert.doesNotMatch(llmsFull, leakRe, 'Leak in llms-full.txt')
console.log(`Static SEO & link audit passed (${htmlFiles.length} HTML pages, ${titles.size} unique titles, 0 broken links, 0 leaks).`)

// 2. Serve site/dist over local HTTP and run Playwright desktop + mobile + light/dark + modal stability checks
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8' }
const server = http.createServer(async (req, res) => {
  const cleanUrl = new URL(req.url, 'http://127.0.0.1').pathname
  let filePath = path.join(distDir, cleanUrl === '/' ? 'index.html' : cleanUrl.endsWith('/') ? cleanUrl + 'index.html' : cleanUrl)
  try {
    const stat = await fs.stat(filePath)
    if (stat.isDirectory()) filePath = path.join(filePath, 'index.html')
    const data = await fs.readFile(filePath)
    res.writeHead(200, { 'content-type': mime[path.extname(filePath)] || 'application/octet-stream' })
    res.end(data)
  } catch {
    res.writeHead(404)
    res.end('Not found')
  }
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const origin = `http://127.0.0.1:${server.address().port}`

let browser
try {
  browser = await launchTestBrowser()
  const routes = ['/', '/studio/', '/studio/components/dialog/', '/studio/components/agent-chat/', '/studio/recipes/', '/notes/', '/notes/components/markdown-reader/', '/templates/', '/ai-agents/']
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 900 }, reducedMotion: 'reduce' })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) errors.push(`${r.status()} ${r.url()}`) })
    for (const theme of ['dark', 'light']) {
      await page.addInitScript((t) => localStorage.setItem('steady-docs-theme', t), theme)
      for (const route of routes) {
        await page.goto(origin + route, { waitUntil: 'networkidle' })
        assert.equal(await page.locator('html').getAttribute('data-theme'), theme, `${route} theme mismatch`)
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
        assert.ok(overflow <= 1, `${route} (${width}px ${theme}) horizontal overflow: ${overflow}px`)
      }
      if (shotDir) {
        await fs.mkdir(shotDir, { recursive: true })
        await page.goto(origin + '/', { waitUntil: 'networkidle' })
        await page.screenshot({ path: path.join(shotDir, `docs-home-${width}-${theme}.png`) })
        if (width === 1440 && theme === 'dark') {
          await page.goto(origin + '/studio/components/dialog/', { waitUntil: 'networkidle' })
          await page.screenshot({ path: path.join(shotDir, `docs-dialog-${width}-${theme}.png`) })
        }
      }
    }
    // Check Cmd+K modal size stability (empty results vs matches) & showcase tab stability
    await page.goto(origin + '/', { waitUntil: 'networkidle' })
    const tabBtn = page.getByRole('tab', { name: 'Notes Gallery' })
    await tabBtn.scrollIntoViewIfNeeded()
    const scrollBefore = await page.evaluate(() => window.scrollY)
    const frameBox1 = await page.locator('.showcase-frame').first().boundingBox()
    await tabBtn.click()
    const scrollAfter = await page.evaluate(() => window.scrollY)
    const frameBox2 = await page.locator('.showcase-frame').first().boundingBox()
    assert.equal(scrollBefore, scrollAfter, `Page scroll jumped when switching showcase tab at ${width}px`)
    assert.deepEqual(frameBox1, frameBox2, `Showcase frame shifted at ${width}px`)

    await page.locator('#search-trigger').click()
    const modal = page.locator('.search-modal')
    await modal.waitFor()
    const boxInitial = await modal.boundingBox()
    await page.locator('#search-input').fill('DataGrid')
    await page.locator('.search-item').first().waitFor()
    const boxFiltered = await modal.boundingBox()
    await page.locator('#search-input').fill('zzzz-definitely-no-match')
    await page.locator('.search-empty').waitFor()
    const boxEmpty = await modal.boundingBox()
    assert.deepEqual(boxInitial, boxFiltered, `Search modal resized when filtering at ${width}px`)
    assert.deepEqual(boxInitial, boxEmpty, `Search modal resized on empty results at ${width}px`)
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('#search-backdrop').isHidden(), true)
    assert.deepEqual(errors, [], `Runtime/network errors at ${width}px: ${errors.join(', ')}`)
    await page.close()
  }
  console.log('Playwright desktop (1440px) & mobile (390px) light/dark, overflow, tab stability & Cmd+K modal stability passed.')
} finally {
  await browser?.close()
  server.close()
}
