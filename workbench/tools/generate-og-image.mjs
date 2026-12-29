import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchTestBrowser } from './test-browser.mjs'

const toolsDir = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(toolsDir, '../..')
const assetsDir = path.join(repoRoot, 'docs/assets')

const loadImg = async (name) =>
  `data:image/png;base64,${(await fs.readFile(path.join(assetsDir, name))).toString('base64')}`

const [analytics, workbench, portfolio, review, notesGallery, notesReader] = await Promise.all([
  loadImg('studio-analytics-dark.png'),
  loadImg('studio-workbench-dark.png'),
  loadImg('studio-portfolio-dark.png'),
  loadImg('studio-review-dark.png'),
  loadImg('notes-gallery-light.png'),
  loadImg('notes-reader-light.png'),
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
    background: #080a0d;
    color: #f4f6fa;
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "SF Pro Display", "Segoe UI", sans-serif;
    -webkit-font-smoothing: antialiased;
    position: relative;
  }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, monospace; }
  .bg-grid {
    position: absolute; inset: 0;
    background-image:
      linear-gradient(to right, rgba(255,255,255,0.032) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(255,255,255,0.032) 1px, transparent 1px);
    background-size: 42px 42px;
    mask-image: radial-gradient(ellipse 85% 85% at 58% 50%, #000 25%, transparent 100%);
  }
  .ambient {
    position: absolute; inset: 0;
    background:
      radial-gradient(ellipse 520px 380px at 66% 42%, rgba(88, 147, 248, 0.14), transparent 72%),
      radial-gradient(ellipse 420px 300px at 88% 72%, rgba(255, 255, 255, 0.08), transparent 70%),
      radial-gradient(ellipse 420px 320px at 18% 36%, rgba(52, 211, 153, 0.07), transparent 70%);
    pointer-events: none;
  }

  .header {
    position: absolute; left: 46px; top: 30px; z-index: 30;
    display: flex; flex-direction: column; gap: 11px;
    width: 440px;
  }
  .badge {
    display: inline-flex; align-items: center; gap: 8px; width: fit-content;
    padding: 5px 11px; border-radius: 999px;
    border: 1px solid rgba(255,255,255,0.14); background: rgba(14,17,22,0.82);
    font-size: 12px; font-weight: 500; color: #c4cddc;
    backdrop-filter: blur(8px);
  }
  .dot { width: 7px; height: 7px; border-radius: 50%; background: #34d399; }
  .brand-row { display: flex; align-items: center; gap: 14px; }
  .mark { width: 40px; height: 40px; color: #fff; flex: none; }
  .mark svg { width: 100%; height: 100%; display: block; }
  h1 { font-size: 46px; line-height: 1; font-weight: 680; letter-spacing: -0.035em; color: #fff; }
  .sub { font-size: 15.5px; color: #a4aec0; max-width: 430px; line-height: 1.48; }
  .chips { display: flex; gap: 8px; margin-top: 2px; }
  .chip {
    padding: 6px 11px; border-radius: 7px;
    border: 1px solid rgba(255,255,255,0.13); background: rgba(16,19,25,0.88);
    font-size: 12px; color: #e0e7f2; backdrop-filter: blur(8px);
  }
  .chip-w { background: #f4f6fa; color: #0e1116; border-color: transparent; font-weight: 600; }

  /* Compact frameless metrics directly below package pills */
  .stats-inline {
    display: flex; gap: 22px; align-items: flex-start;
    margin-top: 4px;
    padding-top: 12px;
    border-top: 1px solid rgba(255,255,255,0.1);
    width: fit-content;
  }
  .stat-item strong {
    display: block; font-size: 16px; font-weight: 650; color: #ffffff;
    line-height: 1.2; font-variant-numeric: tabular-nums;
  }
  .stat-item span {
    display: block; margin-top: 2px; font-size: 10.5px; color: #8c96a8;
  }

  .stage {
    position: absolute; inset: 0;
    perspective: 1700px;
    perspective-origin: 54% 46%;
  }
  .iso-plane {
    position: absolute;
    left: 42px; top: 96px;
    width: 1280px; height: 700px;
    transform-style: preserve-3d;
    transform: rotateX(22deg) rotateY(-24deg) rotateZ(10deg);
  }
  .panel {
    position: absolute;
    border-radius: 12px;
    overflow: hidden;
    background: #14171c;
    border: 1px solid rgba(255,255,255,0.18);
    box-shadow:
      -3px 4px 0 rgba(22, 27, 35, 0.96),
      -4px 5px 0 rgba(255,255,255,0.09),
      -20px 30px 60px rgba(0,0,0,0.82);
  }
  .panel::after {
    content: ''; position: absolute; inset: 0; pointer-events: none;
    background: linear-gradient(135deg, rgba(255,255,255,0.11) 0%, transparent 42%, rgba(0,0,0,0.2) 100%);
  }
  .panel img { width: 100%; height: 100%; object-fit: cover; object-position: left top; display: block; }

  .p-review { left: 26px; top: 218px; width: 392px; height: 256px; transform: translateZ(-40px); opacity: 0.82; }
  .p-workbench { left: 112px; top: 274px; width: 472px; height: 298px; transform: translateZ(35px); border-color: rgba(255,255,255,0.24); }
  .p-analytics { left: 516px; top: -12px; width: 525px; height: 332px; transform: translateZ(88px); border-color: rgba(255,255,255,0.28); }
  .p-analytics img { object-position: left top; }
  .p-portfolio { left: 556px; top: 292px; width: 465px; height: 295px; transform: translateZ(45px); }
  .p-notes {
    left: 942px; top: 106px; width: 335px; height: 265px; transform: translateZ(138px);
    background: #ffffff; border-color: rgba(255,255,255,0.72);
    box-shadow: -3px 4px 0 rgba(210,216,226,0.92), -24px 34px 66px rgba(0,0,0,0.85);
  }
  .p-notes::after { background: linear-gradient(135deg, rgba(255,255,255,0.22) 0%, transparent 50%); }
  .p-reader {
    left: 974px; top: 348px; width: 320px; height: 230px; transform: translateZ(92px);
    background: #ffffff; border-color: rgba(255,255,255,0.55);
    box-shadow: -3px 4px 0 rgba(205,212,222,0.9), -20px 28px 54px rgba(0,0,0,0.8);
  }

  .vignette {
    position: absolute; inset: 0; z-index: 25; pointer-events: none;
    background:
      radial-gradient(ellipse 680px 410px at 14% 16%, rgba(8,10,13,0.95) 0%, rgba(8,10,13,0.58) 54%, transparent 82%),
      linear-gradient(to top, rgba(8,10,13,0.72) 0%, transparent 18%);
  }
</style>
</head>
<body>
  <div class="bg-grid"></div>
  <div class="ambient"></div>
  <div class="stage">
    <div class="iso-plane">
      <div class="panel p-review"><img src="${review}" alt="Steady UI Code Diff Review" /></div>
      <div class="panel p-workbench"><img src="${workbench}" alt="Steady UI AI Delivery Workbench" /></div>
      <div class="panel p-analytics"><img src="${analytics}" alt="Steady UI Business Analytics Console" /></div>
      <div class="panel p-portfolio"><img src="${portfolio}" alt="Steady UI Portfolio & Heatmap" /></div>
      <div class="panel p-notes"><img src="${notesGallery}" alt="Steady UI Notes Swiss Crisp Gallery" /></div>
      <div class="panel p-reader"><img src="${notesReader}" alt="Steady UI Notes Markdown Reader" /></div>
    </div>
  </div>
  <div class="vignette"></div>
  <div class="header">
    <div class="badge"><span class="dot"></span>Open Source · React 19 · MIT</div>
    <div class="brand-row"><span class="mark">${MARK_SVG}</span><h1>Steady UI</h1></div>
    <p class="sub">Zero-drift React UI system built for AI workbenches, analytics consoles, and Swiss Crisp reading spaces.</p>
    <div class="chips">
      <span class="chip mono">@steady-ui/studio</span>
      <span class="chip chip-w mono">@steady-ui/notes</span>
    </div>
    <div class="stats-inline">
      <div class="stat-item"><strong>230+</strong><span>Components</span></div>
      <div class="stat-item"><strong>22</strong><span>Charts</span></div>
      <div class="stat-item"><strong>13</strong><span>Templates</span></div>
      <div class="stat-item"><strong class="mono">/llms.txt</strong><span>Agent-Ready</span></div>
    </div>
  </div>
</body>
</html>`

const browser = await launchTestBrowser()
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
  await page.setContent(html, { waitUntil: 'load' })
  await page.screenshot({ path: path.join(assetsDir, 'og-image.png') })
  console.log('Generated docs/assets/og-image.png (1200x630, 3D-B perspective stack + 1D logo)')
} finally {
  await browser.close()
}
