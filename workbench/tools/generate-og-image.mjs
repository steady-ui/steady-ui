import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchTestBrowser } from './test-browser.mjs'

const toolsDir = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(toolsDir, '../..')
const assetsDir = path.join(repoRoot, 'docs/assets')

const studioWorkbench = (await fs.readFile(path.join(assetsDir, 'studio-workbench-dark.png'))).toString('base64')
const studioPortfolio = (await fs.readFile(path.join(assetsDir, 'studio-portfolio-dark.png'))).toString('base64')
const notesLight = (await fs.readFile(path.join(assetsDir, 'notes-gallery-light.png'))).toString('base64')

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
    background: #0d0f12;
    color: #f4f6f9;
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;
    -webkit-font-smoothing: antialiased;
    position: relative;
  }
  .grid-bg {
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(to right, rgba(255,255,255,0.035) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(255,255,255,0.035) 1px, transparent 1px);
    background-size: 48px 48px;
    mask-image: radial-gradient(ellipse 85% 90% at 30% 40%, #000 40%, transparent 100%);
  }
  .wrap {
    position: relative;
    z-index: 1;
    display: grid;
    grid-template-columns: 500px 1fr;
    gap: 36px;
    height: 100%;
    padding: 56px 56px 56px 60px;
    align-items: center;
  }
  .left {
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  .badge {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    width: fit-content;
    padding: 6px 12px;
    border-radius: 999px;
    border: 1px solid rgba(255,255,255,0.12);
    background: rgba(255,255,255,0.04);
    font-size: 13px;
    font-weight: 500;
    color: #b7c0ce;
    letter-spacing: 0.01em;
  }
  .dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #3b82f6;
  }
  h1 {
    font-size: 56px;
    line-height: 1.04;
    letter-spacing: -0.035em;
    font-weight: 650;
    color: #ffffff;
  }
  .lead {
    font-size: 20px;
    line-height: 1.5;
    color: #a1abbc;
    font-weight: 420;
    max-width: 440px;
  }
  .pills {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 6px;
  }
  .pill {
    padding: 7px 12px;
    border-radius: 8px;
    border: 1px solid rgba(255,255,255,0.1);
    background: #14171d;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 13px;
    color: #dbe3ef;
  }
  .stats {
    display: flex;
    gap: 24px;
    margin-top: 12px;
    padding-top: 20px;
    border-top: 1px solid rgba(255,255,255,0.09);
  }
  .stat strong {
    display: block;
    font-size: 22px;
    font-weight: 620;
    color: #ffffff;
    font-variant-numeric: tabular-nums;
  }
  .stat span {
    font-size: 12.5px;
    color: #8892a4;
  }
  .stage {
    position: relative;
    height: 518px;
    width: 100%;
  }
  .shot {
    position: absolute;
    border-radius: 12px;
    overflow: hidden;
    border: 1px solid rgba(255,255,255,0.13);
    box-shadow: 0 24px 64px rgba(0,0,0,0.65);
    background: #14171c;
  }
  .shot img {
    display: block;
    width: 100%;
    height: auto;
  }
  .shot-main {
    top: 4px;
    left: 0;
    width: 540px;
    z-index: 2;
  }
  .shot-portfolio {
    bottom: 8px;
    left: 34px;
    width: 390px;
    z-index: 3;
    border-color: rgba(255,255,255,0.16);
  }
  .shot-notes {
    bottom: 24px;
    right: -12px;
    width: 300px;
    z-index: 4;
    border: 1px solid rgba(255,255,255,0.22);
    background: #ffffff;
  }
  .tag {
    position: absolute;
    top: 10px;
    right: 10px;
    padding: 3px 8px;
    border-radius: 6px;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.02em;
    background: rgba(13, 15, 18, 0.82);
    color: #e5ebf5;
    border: 1px solid rgba(255,255,255,0.14);
  }
  .shot-notes .tag {
    background: rgba(255,255,255,0.92);
    color: #11141a;
    border-color: rgba(17,20,26,0.12);
  }
</style>
</head>
<body>
  <div class="grid-bg"></div>
  <div class="wrap">
    <div class="left">
      <div class="badge"><span class="dot"></span>Open Source · React 19 · MIT</div>
      <h1>Steady UI</h1>
      <p class="lead">Opinionated, agent-first React UI system. Zero aesthetic drift for AI workbenches, data apps, and Swiss Crisp reading spaces.</p>
      <div class="pills">
        <span class="pill">@steady-ui/studio</span>
        <span class="pill">@steady-ui/notes</span>
      </div>
      <div class="stats">
        <div class="stat"><strong>230+</strong><span>Components</span></div>
        <div class="stat"><strong>22</strong><span>Charts</span></div>
        <div class="stat"><strong>12</strong><span>Templates</span></div>
        <div class="stat"><strong>/llms.txt</strong><span>Agent-Ready</span></div>
      </div>
    </div>
    <div class="stage">
      <div class="shot shot-main">
        <span class="tag">Studio · AI Workbench</span>
        <img src="data:image/png;base64,${studioWorkbench}" alt="Steady UI Studio Workbench" />
      </div>
      <div class="shot shot-portfolio">
        <span class="tag">Studio · Data & Charts</span>
        <img src="data:image/png;base64,${studioPortfolio}" alt="Steady UI Studio Portfolio" />
      </div>
      <div class="shot shot-notes">
        <span class="tag">Notes · Swiss Crisp</span>
        <img src="data:image/png;base64,${notesLight}" alt="Steady UI Notes Gallery" />
      </div>
    </div>
  </div>
</body>
</html>`

const browser = await launchTestBrowser()
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
  await page.setContent(html, { waitUntil: 'load' })
  await page.screenshot({ path: path.join(assetsDir, 'og-image.png') })
  console.log('Generated docs/assets/og-image.png (1200x630)')
} finally {
  await browser.close()
}
