import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchTestBrowser } from './test-browser.mjs'

const toolsDir = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(toolsDir, '../..')
const assetsDir = path.join(repoRoot, 'docs/assets')

const loadImg = async (name) =>
  `data:image/png;base64,${(await fs.readFile(path.join(assetsDir, name))).toString('base64')}`

const [workbench, stocks, portfolio, notesGallery] = await Promise.all([
  loadImg('studio-workbench-dark.png'),
  loadImg('studio-stocks-dark.png'),
  loadImg('studio-portfolio-dark.png'),
  loadImg('notes-gallery-light.png'),
])

const MARK_SVG = `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M4.5 3.5H27.5V10.5H11.5V13.2H20.5V17.5H27.5V28.5H4.5V21.5H20.5V18.8H11.5V14.5H4.5V3.5Z" fill="currentColor"/></svg>`

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1200px;
    height: 630px;
    overflow: hidden;
    background: #0c0e11;
    color: #f5f7fb;
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "SF Pro Display", "Segoe UI", sans-serif;
    -webkit-font-smoothing: antialiased;
    position: relative;
  }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, monospace; }
  .bg-grid {
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px);
    background-size: 44px 44px;
    mask-image: radial-gradient(ellipse 70% 90% at 20% 50%, #000 35%, transparent 100%);
  }
  .layout {
    position: relative;
    z-index: 1;
    display: grid;
    grid-template-columns: 416px 1fr;
    gap: 28px;
    height: 100%;
    padding: 36px 36px 36px 48px;
    align-items: center;
  }
  .left {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  .badge {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    width: fit-content;
    padding: 5px 11px;
    border-radius: 999px;
    border: 1px solid rgba(255,255,255,0.12);
    background: rgba(255,255,255,0.04);
    font-size: 12.5px;
    font-weight: 500;
    color: #b8c2d1;
  }
  .dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #34d399;
  }
  .title-row {
    display: flex;
    align-items: center;
    gap: 15px;
  }
  .mark {
    width: 44px;
    height: 44px;
    color: #ffffff;
    display: grid;
    place-items: center;
    flex: none;
  }
  .mark svg {
    width: 100%;
    height: 100%;
    display: block;
  }
  h1 {
    font-size: 52px;
    line-height: 1;
    letter-spacing: -0.035em;
    font-weight: 680;
    color: #ffffff;
  }
  .lead {
    font-size: 18px;
    line-height: 1.5;
    color: #9ea8b8;
    font-weight: 420;
  }
  .pills {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }
  .pill {
    padding: 6px 11px;
    border-radius: 7px;
    border: 1px solid rgba(255,255,255,0.11);
    background: #14171c;
    font-size: 12.5px;
    color: #dbe3ef;
  }
  .pill-notes {
    background: #f4f6fa;
    color: #111318;
    border-color: transparent;
    font-weight: 600;
  }
  .stat-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 8px;
    margin-top: 4px;
  }
  .stat-box {
    padding: 11px 13px;
    border-radius: 9px;
    border: 1px solid rgba(255,255,255,0.09);
    background: rgba(255,255,255,0.025);
  }
  .stat-box strong {
    display: block;
    font-size: 20px;
    font-weight: 640;
    color: #ffffff;
    font-variant-numeric: tabular-nums;
  }
  .stat-box span {
    font-size: 11.5px;
    color: #8792a5;
  }
  .bento {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    grid-template-rows: repeat(2, 1fr);
    gap: 12px;
    height: 558px;
  }
  .tile {
    position: relative;
    border-radius: 11px;
    overflow: hidden;
    border: 1px solid rgba(255,255,255,0.13);
    background: #14161a;
    box-shadow: 0 12px 32px rgba(0,0,0,0.45);
  }
  .tile img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .t-wb img { object-position: left top; }
  .t-stocks img { object-position: center top; }
  .t-port img { object-position: center top; }
  .t-notes {
    background: #ffffff;
    border-color: rgba(255,255,255,0.28);
  }
  .t-notes img { object-position: center top; }
  .tile-label {
    position: absolute;
    left: 10px;
    bottom: 10px;
    z-index: 3;
    padding: 4px 9px;
    border-radius: 6px;
    font-size: 11.5px;
    font-weight: 600;
    background: rgba(12,14,17,0.86);
    color: #eef2f8;
    border: 1px solid rgba(255,255,255,0.15);
  }
  .t-notes .tile-label {
    background: rgba(255,255,255,0.94);
    color: #111318;
    border-color: rgba(17,19,24,0.14);
  }
</style>
</head>
<body>
  <div class="bg-grid"></div>
  <div class="layout">
    <div class="left">
      <div class="badge"><span class="dot"></span>Open Source · React 19 · MIT</div>
      <div class="title-row"><span class="mark">${MARK_SVG}</span><h1>Steady UI</h1></div>
      <p class="lead">Zero-drift React UI system built for coding agents, AI consoles, quant terminals, and editorial reading spaces.</p>
      <div class="pills">
        <span class="pill mono">@steady-ui/studio</span>
        <span class="pill pill-notes mono">@steady-ui/notes</span>
      </div>
      <div class="stat-grid">
        <div class="stat-box"><strong>230+</strong><span>Locked Components</span></div>
        <div class="stat-box"><strong>22</strong><span>Data &amp; Quant Charts</span></div>
        <div class="stat-box"><strong>12</strong><span>Full-Page Templates</span></div>
        <div class="stat-box"><strong class="mono">/llms.txt</strong><span>Agent-Ready AEO</span></div>
      </div>
    </div>
    <div class="bento">
      <div class="tile t-wb"><img src="${workbench}" alt="Steady UI Studio AI Workbench" /><span class="tile-label">AI Delivery Workbench</span></div>
      <div class="tile t-stocks"><img src="${stocks}" alt="Steady UI Studio Quant & Market Terminal" /><span class="tile-label">Quant &amp; Market Terminal</span></div>
      <div class="tile t-port"><img src="${portfolio}" alt="Steady UI Studio Portfolio & Heatmap" /><span class="tile-label">Portfolio &amp; Heatmap</span></div>
      <div class="tile t-notes"><img src="${notesGallery}" alt="Steady UI Notes Swiss Crisp" /><span class="tile-label">Notes · Swiss Crisp</span></div>
    </div>
  </div>
</body>
</html>`

const browser = await launchTestBrowser()
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
  await page.setContent(html, { waitUntil: 'load' })
  await page.screenshot({ path: path.join(assetsDir, 'og-image.png') })
  console.log('Generated docs/assets/og-image.png (1200x630, 1D logo + 2x2 Bento)')
} finally {
  await browser.close()
}
