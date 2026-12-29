import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { docsCss, docsJs } from './docs-site-assets.mjs'

const toolsDir = path.dirname(fileURLToPath(import.meta.url))
const workbenchDir = path.resolve(toolsDir, '..')
const repoRoot = path.resolve(workbenchDir, '..')

const args = process.argv.slice(2)
const argOf = (flag, fallback) => {
  const idx = args.indexOf(flag)
  return idx >= 0 && args[idx + 1] ? args[idx + 1] : fallback
}

const outDir = path.resolve(repoRoot, argOf('--out', 'site/dist'))
const siteUrl = (argOf('--site-url', process.env.SITE_URL || 'https://steady-ui.dev')).replace(/\/+$/, '')
const basePath = (argOf('--base-path', process.env.BASE_PATH || '')).replace(/\/+$/, '')
const githubRepo = 'https://github.com/steady-ui/steady-ui'
const buildDate = new Date().toISOString().slice(0, 10)

const studioPkg = JSON.parse(await fs.readFile(path.join(repoRoot, 'packages/studio/package.json'), 'utf8'))
const notesPkg = JSON.parse(await fs.readFile(path.join(repoRoot, 'packages/notes/package.json'), 'utf8'))
const studioMeta = JSON.parse(await fs.readFile(path.join(repoRoot, 'packages/studio/dist/components.json'), 'utf8'))
const studioAiGuide = await fs.readFile(path.join(repoRoot, 'packages/studio/AI-GUIDE.md'), 'utf8')
const notesAiGuide = await fs.readFile(path.join(repoRoot, 'packages/notes/AI-GUIDE.md'), 'utf8')
const studioDesign = await fs.readFile(path.join(repoRoot, 'DESIGN.md'), 'utf8')
const notesDesign = await fs.readFile(path.join(repoRoot, 'packages/notes/DESIGN.md'), 'utf8')
const { notesCatalogSections, notesCatalog, notesTemplateCatalog } = await import(
  pathToFileURL(path.join(repoRoot, 'packages/notes/src/gallery/catalog.ts')).href
)

// Parse Notes key props from packages/notes/AI-GUIDE.md table.
const notesPropsByName = new Map()
for (const line of notesAiGuide.split('\n')) {
  const match = line.match(/^\|\s*([^|]+?)\s*\|\s*`([^`]+)`\s*\|\s*(.+?)\s*\|$/)
  if (match) notesPropsByName.set(match[2].trim(), { scenario: match[1].trim(), props: match[3].trim() })
}

const toSlug = (name) =>
  name
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const esc = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const href = (route) => `${basePath}${route}`
const absUrl = (route) => `${siteUrl}${route}`

const HTML_GENERIC_PROPS = new Set([
  'accessKey', 'autoCapitalize', 'autoCorrect', 'autoSave', 'className', 'color', 'content', 'contentEditable',
  'contextMenu', 'dangerouslySetInnerHTML', 'datatype', 'defaultChecked', 'defaultValue', 'dir', 'draggable',
  'enterKeyHint', 'hidden', 'id', 'inert', 'inlist', 'inputMode', 'is', 'itemID', 'itemProp', 'itemRef',
  'itemScope', 'itemType', 'lang', 'nonce', 'popover', 'popoverTarget', 'popoverTargetAction', 'prefix',
  'property', 'radioGroup', 'rel', 'resource', 'results', 'rev', 'role', 'security', 'slot', 'spellCheck',
  'style', 'suppressContentEditableWarning', 'suppressHydrationWarning', 'tabIndex', 'title', 'translate',
  'typeof', 'unselectable', 'vocab', 'about', 'exportparts', 'part',
])

function categorizeStudio(item) {
  const { name, entries } = item
  if (entries.includes('./charts') || entries.includes('./finance') || entries.includes('./return-curve')) {
    return 'Charts & Finance'
  }
  if (
    entries.includes('./agent') ||
    entries.includes('./editor') ||
    /^(Agent|Composer|Diff|Review|FileWorkspace|FileTree|Terminal|Sidebar|AskUser|Approval|ModelSelect|Summary|Message|Execution|ChangeSummary|Thread|BrowserPreview)/.test(name)
  ) {
    return 'AI Agent & Chat'
  }
  if (/^(Dialog|AlertDialog|DeleteDialog|Drawer|ModalForm|DrawerForm|Popover|SettingsPopover|Tooltip|HoverCard|ContextMenu|Menu|CommandPalette|Alert|Toast|Toaster|Badge|Progress|RingProgress|SemiCircleProgress|Meter|Spinner|Skeleton|LoadingOverlay|EmptyState|NotificationCenter|NavigationProgress|SessionIndicator|ActionBar|Lightbox|AsyncBoundary)/.test(name)) {
    return 'Overlays & Feedback'
  }
  if (/^(DataTable|DataGrid|Table|Pagination|FilterBuilder|SavedViews|SearchFilterBar|DataList|Descriptions|DetailPanel|TreeView|KanbanBoard|EventCalendar|JsonViewer|OverflowList|MediaGallery|EditableField)/.test(name)) {
    return 'Data & Tables'
  }
  if (/^(PageShell|PageHeader|Card|FilterBar|StatCard|StatGrid|DesktopShell|Splitter|ScrollArea|Scroller|Tabs|Segmented|Breadcrumbs|Accordion|Collapsible|Disclosure|Toolbar|Divider|Fieldset|Layout|Provider|Theme|Settings)/.test(name)) {
    return 'Layout & Shell'
  }
  if (
    entries.includes('./button') ||
    entries.includes('./core') ||
    /^(Button|IconButton|LinkButton|Input|Textarea|Select|Combobox|MultiSelect|Autocomplete|Checkbox|Switch|Radio|Slider|Range|Date|Month|Year|Quarter|Week|Time|Fiscal|Calendar|Form|File|Dropzone|Attachments|JsonInput|PinInput|Rating|TagsInput|Password|ColorInput|Number|Chip|Pill|Shortcut)/.test(name)
  ) {
    return 'Forms & Inputs'
  }
  return 'Content & Utilities'
}

const STUDIO_CATEGORY_ORDER = [
  'Layout & Shell',
  'Forms & Inputs',
  'Data & Tables',
  'Charts & Finance',
  'AI Agent & Chat',
  'Overlays & Feedback',
  'Content & Utilities',
]

// Normalize Studio components & resolve unique slugs
const studioComponents = []
const studioByName = new Map()
const usedSlugs = new Set()
for (const [id, item] of Object.entries(studioMeta.components)) {
  let slug = toSlug(item.name)
  if (usedSlugs.has(slug)) slug = toSlug(id)
  usedSlugs.add(slug)
  const category = categorizeStudio(item)
  const record = { id, slug, category, ...item }
  studioComponents.push(record)
  studioByName.set(item.name, record)
}
studioComponents.sort((a, b) => a.name.localeCompare(b.name))

const studioByCategory = new Map(STUDIO_CATEGORY_ORDER.map((c) => [c, []]))
for (const comp of studioComponents) {
  studioByCategory.get(comp.category).push(comp)
}

const TEMPLATES = [
  {
    id: 'studio-workbench',
    pkg: '@steady-ui/studio/templates',
    exportName: 'StudioWorkbenchTemplate',
    title: 'AI Delivery Workbench',
    zh: 'AI 智能体交付工作台',
    description: 'Calm two-column AI delivery console combining project session navigation, dense tool-execution timelines, inline diff cards, AgentChat composer, and collapsible diff/file review dock.',
    darkShot: 'studio-workbench-dark.png',
    lightShot: 'studio-workbench-light.png',
  },
  {
    id: 'analytics-dashboard',
    pkg: '@steady-ui/studio/templates',
    exportName: 'AnalyticsDashboardTemplate',
    title: 'Business Analytics Console',
    zh: '业务数据分析后台',
    description: 'High-density BI console combining KPI sparklines, composite bar+line throughput charts, interactive channel donut breakdown, and sortable service telemetry table.',
    darkShot: 'studio-analytics-dark.png',
    lightShot: 'studio-analytics-light.png',
  },
  {
    id: 'desktop-session',
    pkg: '@steady-ui/studio/templates',
    exportName: 'DesktopSessionTemplate',
    title: 'Session & Approval Workbench',
    zh: '会话与审批工作台',
    description: 'Web workbench shell with collapsible project sidebar, rich ProseMirror composer, model picker, approval cards, change summary, and modular workspace inspector.',
    darkShot: 'studio-desktop-dark.png',
    lightShot: 'studio-desktop-light.png',
  },
  {
    id: 'portfolio-workspace',
    pkg: '@steady-ui/studio/templates',
    exportName: 'PortfolioTemplate',
    title: 'Portfolio & Analytics Workbench',
    zh: '投资组合与数据看板',
    description: 'Calendar heatmap, cumulative return curves, asset summary metrics, privacy amount masking, and multi-account holdings ledger.',
    darkShot: 'studio-portfolio-dark.png',
  },
  {
    id: 'review-workspace',
    pkg: '@steady-ui/studio/templates',
    exportName: 'ReviewTemplate',
    title: 'Code Diff & Review Workspace',
    zh: '代码审查工作台',
    description: 'Split/unified diff viewer powered by @pierre/diffs with inline comment threads, file tree navigation, and workspace terminal.',
    darkShot: 'studio-review-dark.png',
  },
  {
    id: 'stock-workspace',
    pkg: '@steady-ui/studio/templates',
    exportName: 'StockWorkspaceTemplate',
    title: 'Market & Candlestick Terminal',
    zh: '自选行情联动工作台',
    description: 'Linked watchlist, candlestick + volume chart, MACD/RSI indicator switcher, and keyboard trading-day cursor.',
    darkShot: 'studio-stocks-dark.png',
  },
  {
    id: 'quant-research',
    pkg: '@steady-ui/studio/templates',
    exportName: 'QuantResearchTemplate',
    title: 'Quantitative Research & Replay',
    zh: '策略研究与调仓回放',
    description: 'Strategy comparison, parameter heatmaps, factor attribution, and step-by-step rebalance replay timeline.',
    darkShot: 'studio-quant-dark.png',
  },
  {
    id: 'market-board',
    pkg: '@steady-ui/studio/templates',
    exportName: 'MarketBoardTemplate',
    title: 'Market Pool & Trend Board',
    zh: '市场看板与股票池走势',
    description: 'Comparative return curves, sector rankings, and customizable time-window controls.',
    darkShot: 'studio-market-dark.png',
  },
  {
    id: 'settings',
    pkg: '@steady-ui/studio/templates',
    exportName: 'SettingsTemplate',
    title: 'Desktop Preferences & Theme Studio',
    zh: '偏好设置与主题编辑器',
    description: 'Structured settings navigation with 29 theme presets, typography scale, contrast slider, and live import/export.',
    darkShot: 'studio-settings-dark.png',
  },
  {
    id: 'notes-gallery',
    pkg: '@steady-ui/notes/templates',
    exportName: 'NotesGalleryTemplate',
    title: 'Swiss Crisp Collection Gallery',
    zh: '全媒介收藏画廊',
    description: 'Masonry/list gallery supporting articles, visual notes, video transcripts, quotes, and curated collections with Swiss & Pure presets.',
    lightShot: 'notes-gallery-light.png',
    darkShot: 'notes-gallery-dark.png',
  },
  {
    id: 'notes-reader',
    pkg: '@steady-ui/notes/templates',
    exportName: 'NotesReaderTemplate',
    title: 'Markdown Reader & AI Companion',
    zh: '深度阅读与 AI 伴读',
    description: 'Editorial GFM Markdown reader with AI brief card, floating highlight toolbar, sticky TOC, image lightbox, and companion Q&A sidebar.',
    lightShot: 'notes-reader-light.png',
  },
  {
    id: 'notes-writing',
    pkg: '@steady-ui/notes/templates',
    exportName: 'NotesWritingTemplate',
    title: 'Distraction-Free Writing Space',
    zh: '个人写作与分栏预览空间',
    description: 'Write / split / preview Markdown editor with outline, live word count, metadata header, AI polish suggestions, and saved reference inserts.',
    lightShot: 'notes-writing-light.png',
  },
]

const sitemapRoutes = []
const searchIndex = []

function codeBlock(code, label = 'TSX') {
  return `<div class="code-block">
  <div class="code-block-head"><span>${esc(label)}</span><button type="button" class="copy-btn" data-copy="${esc(code)}">Copy</button></div>
  <pre><code>${esc(code)}</code></pre>
</div>`
}

function renderLayout({ route, title, description, activeNav, body, sidebar = '', jsonLd = null, priority = '0.7', changefreq = 'weekly' }) {
  sitemapRoutes.push({ route, priority, changefreq })
  const fullTitle = route === '/' ? title : `${title} — Steady UI`
  const canonical = absUrl(route)
  const ogImg = absUrl('/assets/og-image.png')
  const structured = jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>` : ''
  const navLink = (target, label, id) =>
    `<a href="${href(target)}"${activeNav === id ? ' aria-current="page"' : ''}>${esc(label)}</a>`

  return `<!doctype html>
<html lang="en" data-base-path="${esc(basePath)}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(fullTitle)}</title>
  <meta name="description" content="${esc(description)}" />
  <link rel="canonical" href="${esc(canonical)}" />
  <meta property="og:type" content="${route === '/' ? 'website' : 'article'}" />
  <meta property="og:site_name" content="Steady UI" />
  <meta property="og:title" content="${esc(fullTitle)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonical)}" />
  <meta property="og:image" content="${esc(ogImg)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(fullTitle)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${esc(ogImg)}" />
  <link rel="icon" type="image/svg+xml" href="${href('/assets/favicon.svg')}" />
  <link rel="stylesheet" href="${href('/assets/docs.css')}" />
  ${structured}
  <script>(function(){try{var t=localStorage.getItem('steady-docs-theme');if(!t){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.setAttribute('data-theme',t);}catch(e){document.documentElement.setAttribute('data-theme','dark');}})();</script>
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="topbar">
    <div class="topbar-inner">
      <a class="brand" href="${href('/')}">
        <span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none"><path d="M4.5 3.5H27.5V10.5H11.5V13.2H20.5V17.5H27.5V28.5H4.5V21.5H20.5V18.8H11.5V14.5H4.5V3.5Z" fill="currentColor"/></svg></span>
        <span>Steady UI</span>
      </a>
      <nav class="topnav" aria-label="Primary">
        ${navLink('/studio/', 'Studio', 'studio')}
        ${navLink('/notes/', 'Notes', 'notes')}
        ${navLink('/templates/', 'Templates', 'templates')}
        ${navLink('/studio/recipes/', 'Recipes', 'recipes')}
        ${navLink('/ai-agents/', 'AI Agents', 'agents')}
      </nav>
      <div class="topbar-actions">
        <button id="search-trigger" class="search-trigger" type="button" aria-label="Search components and docs">
          <span class="search-label">Search docs…</span>
          <span class="kbd">⌘K</span>
        </button>
        <button id="theme-toggle" class="icon-btn" type="button">Theme</button>
        <a class="icon-btn" href="${githubRepo}" target="_blank" rel="noreferrer">GitHub</a>
      </div>
    </div>
  </header>
  ${sidebar ? `<div class="docs-shell"><aside class="sidebar" aria-label="Documentation navigation">${sidebar}</aside><main id="main" class="docs-main">${body}</main></div>` : `<main id="main" class="container">${body}</main>`}
  <footer class="footer">
    <div class="footer-inner">
      <span>Steady UI · Studio v${esc(studioPkg.version)} · Notes v${esc(notesPkg.version)} · MIT License</span>
      <div class="footer-links">
        <a href="${href('/llms.txt')}">llms.txt</a>
        <a href="${href('/llms-full.txt')}">llms-full.txt</a>
        <a href="${href('/sitemap.xml')}">sitemap.xml</a>
        <a href="${githubRepo}" target="_blank" rel="noreferrer">GitHub</a>
      </div>
    </div>
  </footer>
  <div id="search-backdrop" class="modal-backdrop" hidden>
    <div class="search-modal" role="dialog" aria-modal="true" aria-label="Search Steady UI documentation">
      <div class="search-head">
        <input id="search-input" type="search" placeholder="Search 230+ components, recipes, templates…" autocomplete="off" />
        <span class="kbd">Esc</span>
      </div>
      <div id="search-results" class="search-results" role="listbox"></div>
      <div class="search-foot">
        <span>↑↓ Navigate · ↵ Open · Esc Close</span>
        <span>Studio + Notes</span>
      </div>
    </div>
  </div>
  <script src="${href('/assets/docs.js')}" defer></script>
</body>
</html>`
}

function renderStudioSidebar(activeSlug = '') {
  const overview = `<div class="sidebar-group">
    <h3>@steady-ui/studio</h3>
    <ul class="sidebar-links">
      <li><a href="${href('/studio/')}"${activeSlug === '__overview' ? ' aria-current="page"' : ''}><span>Overview & Entrypoints</span></a></li>
      <li><a href="${href('/studio/recipes/')}"${activeSlug === '__recipes' ? ' aria-current="page"' : ''}><span>Workflow Recipes</span><span class="sidebar-sub">${studioMeta.recipes.length}</span></a></li>
      <li><a href="${href('/templates/')}"><span>Templates</span><span class="sidebar-sub">10</span></a></li>
    </ul>
  </div>`
  const sections = STUDIO_CATEGORY_ORDER.map((cat) => {
    const items = studioByCategory.get(cat)
    return `<div class="sidebar-group">
      <h3>${esc(cat)} (${items.length})</h3>
      <ul class="sidebar-links">
        ${items.map((c) => `<li><a href="${href(`/studio/components/${c.slug}/`)}"${activeSlug === c.slug ? ' aria-current="page"' : ''}><span>${esc(c.name)}</span><span class="sidebar-sub">${esc(c.title)}</span></a></li>`).join('')}
      </ul>
    </div>`
  }).join('')
  return overview + sections
}

function renderNotesSidebar(activeSlug = '') {
  const overview = `<div class="sidebar-group">
    <h3>@steady-ui/notes</h3>
    <ul class="sidebar-links">
      <li><a href="${href('/notes/')}"${activeSlug === '__overview' ? ' aria-current="page"' : ''}><span>Overview & Swiss Crisp</span></a></li>
      <li><a href="${href('/templates/')}"><span>Templates</span><span class="sidebar-sub">3</span></a></li>
    </ul>
  </div>`
  const sections = notesCatalogSections.map((section) => `<div class="sidebar-group">
    <h3>${esc(section.title)} (${section.items.length})</h3>
    <ul class="sidebar-links">
      ${section.items.map((item) => `<li><a href="${href(`/notes/components/${item.id}/`)}"${activeSlug === item.id ? ' aria-current="page"' : ''}><span>${esc(item.english)}</span><span class="sidebar-sub">${esc(item.title)}</span></a></li>`).join('')}
    </ul>
  </div>`).join('')
  return overview + sections
}

async function writePage(route, html) {
  const rel = route === '/' ? 'index.html' : route.replace(/^\/+/, '') + (route.endsWith('/') ? 'index.html' : '')
  const dest = path.join(outDir, rel)
  await fs.mkdir(path.dirname(dest), { recursive: true })
  await fs.writeFile(dest, html)
}

await fs.rm(outDir, { recursive: true, force: true })
await fs.mkdir(path.join(outDir, 'assets'), { recursive: true })

// Copy static CSS, JS, and curated template/OG images
await fs.writeFile(path.join(outDir, 'assets/docs.css'), docsCss)
await fs.writeFile(path.join(outDir, 'assets/docs.js'), docsJs)
const assetFiles = await fs.readdir(path.join(repoRoot, 'docs/assets'))
for (const file of assetFiles) {
  if (file.endsWith('.png') || file.endsWith('.svg') || file.endsWith('.webp')) {
    await fs.copyFile(path.join(repoRoot, 'docs/assets', file), path.join(outDir, 'assets', file))
  }
}

// 1. Landing page (/)
const landingBody = `
<section class="hero">
  <div>
    <div class="eyebrow"><span class="eyebrow-dot"></span>React 19 · MIT Open Source · Agent-First UI</div>
    <h1>Zero-drift React UI built for humans and AI agents.</h1>
    <p class="hero-lead">Steady UI locks calm visual craft inside semantic components, strict surface tiers, machine-readable metadata, and static JSX checks—so developers and coding agents land production interfaces on the first pass.</p>
    <div class="cta-row">
      <a class="btn btn-primary" href="${href('/studio/')}">Explore Studio (${studioComponents.length})</a>
      <a class="btn" href="${href('/notes/')}">Explore Notes (${notesCatalog.length})</a>
      <a class="btn" href="${href('/ai-agents/')}">AI Agent Guide</a>
    </div>
    <div class="install-box">
      <code>npm install @steady-ui/studio @steady-ui/notes</code>
      <button type="button" class="copy-btn" data-copy="npm install @steady-ui/studio @steady-ui/notes">Copy</button>
    </div>
    <div class="metrics">
      <div class="metric"><strong>${studioComponents.length + notesCatalog.length}</strong><span>Components</span></div>
      <div class="metric"><strong>22</strong><span>Built-in Charts</span></div>
      <div class="metric"><strong>13</strong><span>Full Templates</span></div>
      <div class="metric"><strong>/llms.txt</strong><span>AEO Native</span></div>
    </div>
  </div>
  <div class="showcase-card" data-showcase>
    <div class="showcase-bar">
      <strong style="font-size:12.5px;color:var(--ink-secondary)">Live Rendered Templates</strong>
      <div class="showcase-tabs" role="tablist" aria-label="Preview template">
        <button type="button" class="showcase-tab" role="tab" data-tab="studio-workbench" aria-selected="true">Studio Workbench</button>
        <button type="button" class="showcase-tab" role="tab" data-tab="analytics" aria-selected="false">Analytics BI</button>
        <button type="button" class="showcase-tab" role="tab" data-tab="portfolio" aria-selected="false">Portfolio</button>
        <button type="button" class="showcase-tab" role="tab" data-tab="notes-gallery" aria-selected="false">Notes Gallery</button>
      </div>
    </div>
    <div class="showcase-frame">
      <img data-panel="studio-workbench" src="${href('/assets/studio-workbench-dark.png')}" alt="Steady UI Studio AI Delivery Workbench in dark mode" width="1440" height="900" />
      <img data-panel="analytics" src="${href('/assets/studio-analytics-dark.png')}" alt="Steady UI Studio Business Analytics Console in dark mode" width="1440" height="900" hidden />
      <img data-panel="portfolio" src="${href('/assets/studio-portfolio-dark.png')}" alt="Steady UI Studio Portfolio and Data Charts in dark mode" width="1440" height="900" hidden />
      <img data-panel="notes-gallery" src="${href('/assets/notes-gallery-light.png')}" alt="Steady UI Notes Swiss Crisp Collection Gallery" width="1440" height="900" hidden />
    </div>
  </div>
</section>

<section class="section">
  <div class="section-head">
    <div>
      <h2>Two isolated design suites, zero CSS collision</h2>
      <p>Adopt one package or mix both safely inside the same React application with completely isolated CSS custom properties.</p>
    </div>
  </div>
  <div class="grid-2">
    <a class="card card-link" href="${href('/studio/')}">
      <div class="pill-row">
        <span class="pill pill-accent">@steady-ui/studio</span>
        <span class="pill">v${esc(studioPkg.version)}</span>
        <span class="pill">--cx-* / .cx-theme</span>
      </div>
      <h3>Steady UI Studio</h3>
      <p>High-density desktop tools, AI agent workbenches, forms, 50k-row data grids, code diff review, and 22 chart primitives. Three calm neutral surface tiers with 1px hairlines and per-component CSS entries.</p>
    </a>
    <a class="card card-link" href="${href('/notes/')}">
      <div class="pill-row">
        <span class="pill pill-ok">@steady-ui/notes</span>
        <span class="pill">v${esc(notesPkg.version)}</span>
        <span class="pill">--jn-* / .jn-theme</span>
      </div>
      <h3>Steady UI Notes</h3>
      <p>Swiss Crisp multi-media collection gallery, editorial Markdown reader with highlight toolbar and AI companion panel, plus a write/split/preview Markdown studio. Supports React 18.3 through 19.x.</p>
    </a>
  </div>
</section>

<section class="section">
  <div class="section-head">
    <div>
      <h2>Engineered for AI coding workflows</h2>
      <p>Why Claude Code, Cursor, Codex, and Antigravity produce cleaner UI with Steady UI than unconstrained utility primitives.</p>
    </div>
    <a class="btn" href="${href('/ai-agents/')}">Read Agent Integration Guide →</a>
  </div>
  <div class="grid-3">
    <div class="card">
      <h3>Locked Aesthetic Defaults</h3>
      <p>Surface tiers, hairlines, radii, typography scales, dark mode, and mobile breakpoints live inside components—never left to ad-hoc utility classes.</p>
    </div>
    <div class="card">
      <h3>Machine-Readable Contract</h3>
      <p>Every package ships <code>AI-GUIDE.md</code>, typed <code>components.json</code> with defaults and anti-patterns, plus public <code>/llms.txt</code> &amp; <code>/llms-full.txt</code>.</p>
    </div>
    <div class="card">
      <h3>Per-Component CSS &amp; Static Guard</h3>
      <p>Import only what a page uses (<code>@steady-ui/studio/styles/Button</code>) and catch anti-patterns before shipping with <code>studio:assist</code>.</p>
    </div>
  </div>
</section>

<section class="section">
  <div class="section-head">
    <div>
      <h2>Production Templates Showcase</h2>
      <p>Every template is composed strictly from public package exports and verified across desktop (1440px) and mobile (390px) in both light and dark modes.</p>
    </div>
    <a class="btn" href="${href('/templates/')}">View All 13 Templates →</a>
  </div>
  <div class="grid-3">
    ${TEMPLATES.slice(0, 6).map((tpl) => `<a class="card card-link shot-card" href="${href('/templates/')}#${esc(tpl.id)}">
      <div class="shot-wrap"><img src="${href('/assets/' + (tpl.darkShot || tpl.lightShot))}" alt="${esc(tpl.title)}" loading="lazy" width="1440" height="900" /></div>
      <div class="shot-body">
        <span class="pill" style="width:fit-content">${esc(tpl.pkg)}</span>
        <h3>${esc(tpl.title)}</h3>
        <p>${esc(tpl.description)}</p>
      </div>
    </a>`).join('')}
  </div>
</section>

<section class="section">
  <div class="section-head">
    <div>
      <h2>Quick Start in 10 Lines</h2>
      <p>Wrap your view in <code>&lt;Theme&gt;</code> or <code>&lt;NotesTheme&gt;</code>, import the package CSS once, and compose.</p>
    </div>
  </div>
  <div class="grid-2">
    <div>
      <h3 class="h3-section">Steady UI Studio</h3>
      ${codeBlock(`import { Theme, PageShell, PageHeader, StatGrid, StatCard, Card, Button } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export function Dashboard() {
  return (
    <Theme theme="dark" preset="studio">
      <PageShell header={<PageHeader title="Operations" actions={<Button tone="solid">New Task</Button>} />}>
        <StatGrid>
          <StatCard label="Active Runs" value="128" delta="+12.4%" deltaTone="positive" />
          <StatCard label="Median Latency" value="420 ms" delta="-8.1%" deltaTone="positive" />
        </StatGrid>
        <Card title="Activity" meta="Live">Workspace content</Card>
      </PageShell>
    </Theme>
  )
}`, 'Studio Quick Start')}
    </div>
    <div>
      <h3 class="h3-section">Steady UI Notes</h3>
      ${codeBlock(`import { NotesTheme, ReaderShell, MarkdownReader } from '@steady-ui/notes'
import '@steady-ui/notes/styles.css'

export function ArticleView({ markdown }: { markdown: string }) {
  return (
    <NotesTheme theme="light" preset="swiss">
      <ReaderShell onBack={() => history.back()}>
        <MarkdownReader content={markdown} showToc enableLightbox />
      </ReaderShell>
    </NotesTheme>
  )
}`, 'Notes Quick Start')}
    </div>
  </div>
</section>`

await writePage('/', renderLayout({
  route: '/',
  title: 'Steady UI — Opinionated, Agent-First React UI System',
  description: 'An opinionated, agent-first React 19 UI system (@steady-ui/studio & @steady-ui/notes) with 230+ components, 22 charts, AI workbench primitives, Swiss Crisp Markdown reading, and native /llms.txt support.',
  activeNav: 'home',
  body: landingBody,
  priority: '1.0',
  changefreq: 'daily',
  jsonLd: {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Steady UI',
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Web',
    license: 'https://opensource.org/licenses/MIT',
    url: siteUrl,
    codeRepository: githubRepo,
    softwareVersion: studioPkg.version,
    description: 'Opinionated, agent-first React UI system with @steady-ui/studio and @steady-ui/notes.',
  },
}))

searchIndex.push(
  { title: 'Steady UI Home', subtitle: 'Overview of Studio & Notes React UI packages', kind: 'Guide', url: '/', keywords: 'home install quickstart' },
  { title: 'Studio Overview', subtitle: `${studioComponents.length} desktop, chart, form, and AI workbench components`, kind: 'Package', url: '/studio/', keywords: '@steady-ui/studio entrypoints' },
  { title: 'Notes Overview', subtitle: `${notesCatalog.length} Swiss Crisp gallery, Markdown reader, and writing components`, kind: 'Package', url: '/notes/', keywords: '@steady-ui/notes swiss crisp markdown' },
  { title: 'Workflow Recipes', subtitle: `${studioMeta.recipes.length} opinionated page & component combinations`, kind: 'Recipes', url: '/studio/recipes/', keywords: 'patterns architecture' },
  { title: 'Templates Gallery', subtitle: '13 full-page verified workbench, analytics, data, and notes templates', kind: 'Templates', url: '/templates/', keywords: 'workbench analytics dashboard desktop session portfolio gallery reader writing' },
  { title: 'AI Agents & Vibe Coding Guide', subtitle: 'Claude Code, Cursor, Codex, Antigravity, /llms.txt, and static guard', kind: 'AI Guide', url: '/ai-agents/', keywords: 'claude cursor codex llms.txt skill ai-guide' },
)

// 2. Studio overview (/studio/)
const studioOverviewBody = `
<div class="breadcrumbs"><a href="${href('/')}">Home</a><span>/</span><span>Studio</span></div>
<h1 class="page-title">Steady UI Studio</h1>
<p class="page-subtitle">High-density React 19 UI system for desktop tools, AI agent workbenches, forms, 50k-row data grids, and 22 chart primitives. Calm 3-tier neutral planes, 1px hairlines, and strict token isolation (<code>--cx-*</code>).</p>
<div class="meta-strip">
  <span class="pill pill-accent">@steady-ui/studio@${esc(studioPkg.version)}</span>
  <span class="pill">${studioComponents.length} Components</span>
  <span class="pill">${studioMeta.recipes.length} Recipes</span>
  <span class="pill">React >=19.2 &lt;20</span>
  <span class="pill">MIT License</span>
</div>
${codeBlock(`npm install @steady-ui/studio`, 'Install')}
<h2 class="h2-section">Subpath Entrypoints</h2>
<div class="table-wrap">
  <table class="api">
    <thead><tr><th>Import Path</th><th>Stylesheet</th><th>Best For</th></tr></thead>
    <tbody>
      <tr><td><code>@steady-ui/studio</code></td><td><code>@steady-ui/studio/styles.css</code> or <code>/styles/&lt;Name&gt;</code></td><td>Full workbench or per-component CSS bundling</td></tr>
      <tr><td><code>@steady-ui/studio/core</code></td><td><code>@steady-ui/studio/core/styles.css</code></td><td>Buttons, inputs, forms, selects, segmented controls</td></tr>
      <tr><td><code>@steady-ui/studio/charts</code></td><td><code>@steady-ui/studio/charts/styles.css</code></td><td>22 generic data visualization charts</td></tr>
      <tr><td><code>@steady-ui/studio/finance</code></td><td><code>@steady-ui/studio/finance/styles.css</code></td><td>Candlestick, stock quote, portfolio, and quant research charts</td></tr>
      <tr><td><code>@steady-ui/studio/agent</code></td><td><code>@steady-ui/studio/agent/styles.css</code></td><td>AgentChat, tool cards, activity timelines, model picker</td></tr>
      <tr><td><code>@steady-ui/studio/editor</code></td><td><code>@steady-ui/studio/editor/styles.css</code></td><td>Rich ProseMirror composer, mentions, attachments</td></tr>
      <tr><td><code>@steady-ui/studio/icons/common</code></td><td><code>@steady-ui/studio/icons/styles.css</code></td><td>53 tree-shakeable ISC Lucide icons (&lt;1 KB per icon)</td></tr>
      <tr><td><code>@steady-ui/studio/templates</code></td><td><code>@steady-ui/studio/styles.css</code></td><td>8 complete workbench page templates</td></tr>
    </tbody>
  </table>
</div>
${STUDIO_CATEGORY_ORDER.map((cat) => {
  const items = studioByCategory.get(cat)
  return `<h2 class="h2-section" id="${toSlug(cat)}">${esc(cat)} (${items.length})</h2>
  <div class="comp-grid">
    ${items.map((c) => `<a class="comp-card" href="${href(`/studio/components/${c.slug}/`)}">
      <div class="comp-card-top"><span class="comp-card-name">${esc(c.name)}</span><span class="comp-card-zh">${esc(c.title)}</span></div>
      <p class="comp-card-desc">${esc(c.scenario)}</p>
    </a>`).join('')}
  </div>`
}).join('')}`

await writePage('/studio/', renderLayout({
  route: '/studio/',
  title: 'Steady UI Studio Components',
  description: `Explore all ${studioComponents.length} React 19 components in @steady-ui/studio — desktop shells, forms, data grids, 22 charts, and AI agent chat primitives.`,
  activeNav: 'studio',
  sidebar: renderStudioSidebar('__overview'),
  body: studioOverviewBody,
  priority: '0.95',
}))

// 3. Individual Studio component pages (214 SEO pages)
for (const comp of studioComponents) {
  const propEntries = Object.entries(comp.props || {})
  const domainProps = []
  const genericProps = []
  for (const [propName, info] of propEntries) {
    const isGeneric = HTML_GENERIC_PROPS.has(propName) && !info.required && !info.description && !('defaultValue' in info) && !('defaultExpression' in info)
    if (isGeneric) genericProps.push([propName, info])
    else domainProps.push([propName, info])
  }
  domainProps.sort((a, b) => Number(b[1].required) - Number(a[1].required) || a[0].localeCompare(b[0]))

  const renderPropRows = (rows) =>
    rows
      .map(([propName, info]) => {
        const defaultVal =
          'defaultValue' in info
            ? JSON.stringify(info.defaultValue)
            : 'defaultExpression' in info
              ? info.defaultExpression
              : '—'
        const typeStr = (info.types || []).join(' | ')
        return `<tr>
          <td><code>${esc(propName)}</code>${info.required ? ' <span class="pill pill-warn">required</span>' : ''}</td>
          <td><code>${esc(typeStr)}</code></td>
          <td><code>${esc(defaultVal)}</code></td>
          <td>${esc(info.description || '')}</td>
        </tr>`
      })
      .join('')

  const styleImport = `@steady-ui/studio/${comp.style.replace(/^\.\//, '')}`
  const importSnippet = `import { ${comp.name} } from '@steady-ui/studio'\nimport '${styleImport}'`
  const linkPeer = (name) => {
    const peer = studioByName.get(name)
    return peer ? `<a class="pill pill-accent" href="${href(`/studio/components/${peer.slug}/`)}">${esc(name)}</a>` : `<span class="pill">${esc(name)}</span>`
  }

  const examplesHtml = [
    comp.example ? `<h3 class="h3-section">Primary Example</h3>${codeBlock(comp.example, `${comp.name}.tsx`)}` : '',
    ...(comp.examples || []).map((ex) => `<h3 class="h3-section">${esc(ex.title || 'Example')}</h3>${codeBlock(ex.code, 'TSX')}`),
  ].join('')

  const body = `
<div class="breadcrumbs"><a href="${href('/')}">Home</a><span>/</span><a href="${href('/studio/')}">Studio</a><span>/</span><a href="${href(`/studio/#${toSlug(comp.category)}`)}">${esc(comp.category)}</a><span>/</span><span>${esc(comp.name)}</span></div>
<h1 class="page-title">${esc(comp.name)} <span style="font-weight:450;color:var(--ink-tertiary);font-size:0.65em">${esc(comp.title)}</span></h1>
<p class="page-subtitle">${esc(comp.scenario)}${comp.behavior ? ' ' + esc(comp.behavior) : ''}</p>
<div class="meta-strip">
  ${comp.entries.map((e) => `<span class="pill">${esc(e === '.' ? '@steady-ui/studio' : '@steady-ui/studio' + e.slice(1))}</span>`).join('')}
  <span class="pill pill-ok">Per-component CSS: ${esc(styleImport)}</span>
</div>
${codeBlock(importSnippet, 'Import')}
<h2 class="h2-section">When to Use (Agent Decision Rules)</h2>
<div class="guidance-grid">
  <div class="card">
    <h3>Avoid When</h3>
    <p>${esc(comp.avoidWhen)}</p>
  </div>
  <div class="card">
    <h3>Alternatives</h3>
    <div class="pill-row">${(comp.alternatives || []).map(linkPeer).join('')}</div>
  </div>
  <div class="card">
    <h3>Recommended With</h3>
    <div class="pill-row">${(comp.recommendedWith || []).map(linkPeer).join('')}</div>
  </div>
</div>
<h2 class="h2-section">Props API (${domainProps.length})</h2>
${domainProps.length ? `<div class="table-wrap"><table class="api"><thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody>${renderPropRows(domainProps)}</tbody></table></div>` : '<p style="color:var(--ink-secondary)">Accepts standard HTML element attributes.</p>'}
${genericProps.length ? `<details class="fold"><summary>Inherited HTML attributes (${genericProps.length})</summary><div style="padding:0 12px 12px"><div class="pill-row">${genericProps.map(([p]) => `<span class="pill">${esc(p)}</span>`).join('')}</div></div></details>` : ''}
<h2 class="h2-section">Usage Examples</h2>
${examplesHtml}`

  const route = `/studio/components/${comp.slug}/`
  await writePage(route, renderLayout({
    route,
    title: `${comp.name} (${comp.title}) — Studio`,
    description: `${comp.name} (${comp.title}) in @steady-ui/studio: ${comp.scenario} Includes TypeScript props, per-component CSS import, usage examples, and agent selection rules.`,
    activeNav: 'studio',
    sidebar: renderStudioSidebar(comp.slug),
    body,
    priority: '0.8',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'TechArticle',
      headline: `${comp.name} — Steady UI Studio`,
      description: comp.scenario,
      url: absUrl(route),
      dateModified: buildDate,
      about: { '@type': 'SoftwareSourceCode', name: comp.name, programmingLanguage: 'TypeScript' },
    },
  }))

  searchIndex.push({
    title: comp.name,
    subtitle: `${comp.title} · ${comp.scenario}`,
    kind: `Studio · ${comp.category}`,
    url: route,
    keywords: `${comp.id} ${comp.entries.join(' ')} ${(comp.recommendedWith || []).join(' ')}`,
  })
}

// 4. Studio Recipes (/studio/recipes/)
const recipesBody = `
<div class="breadcrumbs"><a href="${href('/')}">Home</a><span>/</span><a href="${href('/studio/')}">Studio</a><span>/</span><span>Recipes</span></div>
<h1 class="page-title">Studio Workflow Recipes</h1>
<p class="page-subtitle">Canonical component combinations for common desktop tool, data dashboard, and AI agent workflows. Use <code>npm run studio:assist -- choose &lt;scenario&gt;</code> in your terminal for programmatic lookup.</p>
<div class="grid-2">
  ${studioMeta.recipes.map((r) => `<div class="card">
    <div class="pill-row">
      <span class="pill pill-accent">${esc(r.id)}</span>
      ${r.components.map((name) => {
        const target = studioByName.get(name)
        return target ? `<a class="pill" href="${href(`/studio/components/${target.slug}/`)}">${esc(name)}</a>` : `<span class="pill">${esc(name)}</span>`
      }).join('')}
    </div>
    <p>${esc(r.guidance)}</p>
    <div class="pill-row">${(r.keywords || []).map((k) => `<span class="pill" style="font-family:inherit">${esc(k)}</span>`).join('')}</div>
  </div>`).join('')}
</div>`

await writePage('/studio/recipes/', renderLayout({
  route: '/studio/recipes/',
  title: 'Studio Workflow Recipes',
  description: 'Opinionated React page & workflow recipes for Steady UI Studio: 50k-row data grids, multi-condition filters, AI chat, diff review, wizards, and analytics dashboards.',
  activeNav: 'recipes',
  sidebar: renderStudioSidebar('__recipes'),
  body: recipesBody,
  priority: '0.85',
}))

// 5. Notes overview (/notes/)
const notesOverviewBody = `
<div class="breadcrumbs"><a href="${href('/')}">Home</a><span>/</span><span>Notes</span></div>
<h1 class="page-title">Steady UI Notes</h1>
<p class="page-subtitle">A Swiss Crisp React UI suite for content collection galleries, editorial Markdown reading, AI companion sidebars, and distraction-free writing spaces. Completely isolated via <code>--jn-*</code> CSS tokens and compatible with React 18.3–19.x.</p>
<div class="meta-strip">
  <span class="pill pill-ok">@steady-ui/notes@${esc(notesPkg.version)}</span>
  <span class="pill">${notesCatalog.length} Components</span>
  <span class="pill">3 Full Templates</span>
  <span class="pill">React 18.3–19.x</span>
  <span class="pill">220 KB tarball</span>
</div>
${codeBlock(`npm install @steady-ui/notes`, 'Install')}
<div class="grid-2" style="margin:20px 0 28px">
  <div class="card shot-card">
    <div class="shot-wrap"><img src="${href('/assets/notes-gallery-light.png')}" alt="Steady UI Notes Gallery" width="1440" height="900" /></div>
    <div class="shot-body"><h3>Swiss Crisp Preset</h3><p>Cool neutral canvas + pure white 1px hairline cards + crisp 10px geometry.</p></div>
  </div>
  <div class="card shot-card">
    <div class="shot-wrap"><img src="${href('/assets/notes-reader-light.png')}" alt="Steady UI Notes Reader" width="1440" height="900" /></div>
    <div class="shot-body"><h3>Editorial Reader &amp; AI Companion</h3><p>GFM tables, callouts, lightbox, highlight toolbar, sticky TOC, and side Q&amp;A panel.</p></div>
  </div>
</div>
${notesCatalogSections.map((section) => `<h2 class="h2-section">${esc(section.title)} (${section.items.length})</h2>
  <div class="comp-grid">
    ${section.items.map((item) => {
      const extra = notesPropsByName.get(item.english)
      return `<a class="comp-card" href="${href(`/notes/components/${item.id}/`)}">
        <div class="comp-card-top"><span class="comp-card-name">${esc(item.english)}</span><span class="comp-card-zh">${esc(item.title)}</span></div>
        <p class="comp-card-desc">${esc(extra?.scenario || item.title)}</p>
      </a>`
    }).join('')}
  </div>`).join('')}`

await writePage('/notes/', renderLayout({
  route: '/notes/',
  title: 'Steady UI Notes Components',
  description: 'Explore @steady-ui/notes — Swiss Crisp React components for multi-media collection galleries, GFM Markdown readers, AI companion sidebars, and writing spaces.',
  activeNav: 'notes',
  sidebar: renderNotesSidebar('__overview'),
  body: notesOverviewBody,
  priority: '0.95',
}))

// 6. Individual Notes component pages (19 SEO pages)
for (const section of notesCatalogSections) {
  for (const item of section.items) {
    const extra = notesPropsByName.get(item.english)
    const snippet = `import { NotesTheme, ${item.english} } from '@steady-ui/notes'\nimport '@steady-ui/notes/styles.css'\n\nexport function Example() {\n  return (\n    <NotesTheme theme="light" preset="swiss">\n      ${item.example}\n    </NotesTheme>\n  )\n}`
    const route = `/notes/components/${item.id}/`
    const body = `
<div class="breadcrumbs"><a href="${href('/')}">Home</a><span>/</span><a href="${href('/notes/')}">Notes</a><span>/</span><span>${esc(item.english)}</span></div>
<h1 class="page-title">${esc(item.english)} <span style="font-weight:450;color:var(--ink-tertiary);font-size:0.65em">${esc(item.title)}</span></h1>
<p class="page-subtitle">${esc(extra?.scenario || item.title)} · Section: ${esc(section.title)}.</p>
<div class="meta-strip">
  <span class="pill pill-ok">@steady-ui/notes</span>
  <span class="pill">Alias: Notes${esc(item.english)}</span>
  <span class="pill">@steady-ui/notes/styles.css</span>
</div>
${extra?.props ? `<h2 class="h2-section">Key Props</h2><div class="card"><p><code>${esc(extra.props)}</code></p></div>` : ''}
<h2 class="h2-section">Quick Example</h2>
${codeBlock(snippet, `${item.english}.tsx`)}
<h2 class="h2-section">Related in ${esc(section.title)}</h2>
<div class="pill-row">
  ${section.items.filter((x) => x.id !== item.id).map((x) => `<a class="pill pill-accent" href="${href(`/notes/components/${x.id}/`)}">${esc(x.english)}</a>`).join('')}
</div>`

    await writePage(route, renderLayout({
      route,
      title: `${item.english} (${item.title}) — Notes`,
      description: `${item.english} (${item.title}) in @steady-ui/notes: ${extra?.scenario || item.title}. Swiss Crisp React component with TypeScript definitions and zero CSS leakage.`,
      activeNav: 'notes',
      sidebar: renderNotesSidebar(item.id),
      body,
      priority: '0.8',
    }))

    searchIndex.push({
      title: item.english,
      subtitle: `${item.title} · ${extra?.scenario || section.title}`,
      kind: `Notes · ${section.title}`,
      url: route,
      keywords: `${item.id} Notes${item.english} @steady-ui/notes`,
    })
  }
}

// 7. Templates Showcase (/templates/)
const templatesBody = `
<div class="breadcrumbs"><a href="${href('/')}">Home</a><span>/</span><span>Templates</span></div>
<h1 class="page-title">Full-Page Templates</h1>
<p class="page-subtitle">13 production-grade page templates spanning AI delivery workbenches, business analytics, code review, financial dashboards, and Swiss Crisp reading/writing spaces. Import directly from <code>@steady-ui/studio/templates</code> or <code>@steady-ui/notes/templates</code>.</p>
<div style="display:flex;flex-direction:column;gap:28px;margin-top:24px">
  ${TEMPLATES.map((tpl) => {
    const hasBoth = tpl.darkShot && tpl.lightShot
    const shotHtml = hasBoth
      ? `<div class="showcase-card" data-showcase>
          <div class="showcase-bar">
            <strong>${esc(tpl.title)} <span style="font-weight:400;color:var(--ink-tertiary)">· ${esc(tpl.zh)}</span></strong>
            <div class="showcase-tabs" role="tablist">
              <button type="button" class="showcase-tab" role="tab" data-tab="first" aria-selected="true">${tpl.pkg.includes('notes') ? 'Light' : 'Dark'}</button>
              <button type="button" class="showcase-tab" role="tab" data-tab="second" aria-selected="false">${tpl.pkg.includes('notes') ? 'Dark' : 'Light'}</button>
            </div>
          </div>
          <div class="showcase-frame">
            <img data-panel="first" src="${href('/assets/' + (tpl.pkg.includes('notes') ? tpl.lightShot : tpl.darkShot))}" alt="${esc(tpl.title)}" loading="lazy" width="1440" height="900" />
            <img data-panel="second" src="${href('/assets/' + (tpl.pkg.includes('notes') ? tpl.darkShot : tpl.lightShot))}" alt="${esc(tpl.title)} alternate theme" loading="lazy" width="1440" height="900" hidden />
          </div>
        </div>`
      : `<div class="showcase-card">
          <div class="showcase-bar">
            <strong>${esc(tpl.title)} <span style="font-weight:400;color:var(--ink-tertiary)">· ${esc(tpl.zh)}</span></strong>
            <span class="pill">${esc(tpl.pkg)}</span>
          </div>
          <div class="showcase-frame">
            <img src="${href('/assets/' + (tpl.darkShot || tpl.lightShot))}" alt="${esc(tpl.title)}" loading="lazy" width="1440" height="900" />
          </div>
        </div>`
    return `<section id="${esc(tpl.id)}" style="scroll-margin-top:72px">
      ${shotHtml}
      <p style="margin:12px 0 8px;color:var(--ink-secondary)">${esc(tpl.description)}</p>
      ${codeBlock(`import { ${tpl.exportName} } from '${tpl.pkg}'\nimport '${tpl.pkg.replace('/templates', '/styles.css')}'`, 'Import Template')}
    </section>`
  }).join('')}
</div>`

await writePage('/templates/', renderLayout({
  route: '/templates/',
  title: 'Templates Showcase',
  description: 'Visual gallery of all 13 verified React templates in @steady-ui/studio and @steady-ui/notes — AI Delivery Workbench, Business Analytics Console, Portfolio Analytics, Diff Review, Swiss Crisp Gallery, Markdown Reader, and Writing Space.',
  activeNav: 'templates',
  body: templatesBody,
  priority: '0.9',
}))

// 8. AI Agents & Vibe Coding Guide (/ai-agents/)
const aiAgentsBody = `
<div class="breadcrumbs"><a href="${href('/')}">Home</a><span>/</span><span>AI Agents</span></div>
<h1 class="page-title">Built for AI Coding Agents</h1>
<p class="page-subtitle">Connect Claude Code, Cursor, Codex, or Antigravity to Steady UI so generated interfaces stay crisp, accessible, and visually consistent across every iteration.</p>
<div class="grid-3" style="margin:20px 0 28px">
  <a class="card card-link" href="${href('/llms.txt')}">
    <span class="pill pill-accent" style="width:fit-content">llmstxt.org</span>
    <h3>/llms.txt</h3>
    <p>Concise structured index for LLMs and RAG crawlers to discover Studio, Notes, recipes, and templates.</p>
  </a>
  <a class="card card-link" href="${href('/llms-full.txt')}">
    <span class="pill pill-ok" style="width:fit-content">Single-File Corpus</span>
    <h3>/llms-full.txt</h3>
    <p>Complete design principles, AI guides, 13 workflow recipes, and all ${studioComponents.length + notesCatalog.length} component signatures in one file.</p>
  </a>
  <div class="card">
    <span class="pill" style="width:fit-content">In-Package Metadata</span>
    <h3>components.json + AI-GUIDE.md</h3>
    <p>Shipped inside every npm package so local agents inspect exact props, defaults, and anti-patterns offline.</p>
  </div>
</div>

<h2 class="h2-section">1. Drop-in Rules for CLAUDE.md / AGENTS.md / .cursorrules</h2>
${codeBlock(`# UI System Rules (Steady UI)
- Use @steady-ui/studio for dashboards, tools, forms, tables, charts, and AI chat.
- Use @steady-ui/notes for galleries, Markdown reading, AI companion sidebars, and writing spaces.
- Before writing JSX, read node_modules/@steady-ui/studio/AI-GUIDE.md or node_modules/@steady-ui/notes/AI-GUIDE.md.
- Never write raw <select>, <input type="checkbox">, or inline borderRadius/boxShadow overrides on Steady UI components.
- Never wrap SeriesChart, CompositeChart, MatrixChart, or RankedChart inside <Card> (they ship their own frame).
- Import per-component styles (@steady-ui/studio/styles/Button) or package styles once (@steady-ui/studio/styles.css).`, 'AGENTS.md / CLAUDE.md')}

<h2 class="h2-section">2. Programmatic Selection & Static JSX Verification</h2>
${codeBlock(`# Ask Steady UI which components fit a scenario
npm run studio:assist -- choose "editable data grid with filters"

# Inspect exact props or runnable example for a component
npm run studio:assist -- props DataGrid
npm run studio:assist -- example AgentChat

# Static JSX audit (catches native controls, wrong prop names, nested cards, style overrides)
npm run studio:assist -- check ./src/pages/OrdersPage.tsx`, 'CLI Usage')}

<h2 class="h2-section">3. Key Anti-Patterns Automatically Prevented</h2>
<div class="table-wrap">
  <table class="api">
    <thead><tr><th>Common AI Drift</th><th>Steady UI Enforcement</th></tr></thead>
    <tbody>
      <tr><td>Ad-hoc gray palettes &amp; inconsistent dark-mode contrast</td><td>Three locked neutral surface tiers (<code>--cx-workspace-surface</code>, <code>--cx-card-surface</code>, <code>--cx-elevated</code>) verified across light &amp; dark.</td></tr>
      <tr><td>Wrapping self-framed charts in extra cards</td><td><code>studio:assist</code> flags <code>&lt;Card&gt;&lt;SeriesChart /&gt;&lt;/Card&gt;</code> statically.</td></tr>
      <tr><td>Hallucinating prop names (<code>Alert description</code>, <code>align="right"</code>)</td><td>Strict TypeScript declarations + <code>components.json</code> + static JSX checks.</td></tr>
      <tr><td>Layout jitter when switching tabs or searching in popovers</td><td>Locked container geometry with internal scroll slots verified at 1440px &amp; 390px.</td></tr>
    </tbody>
  </table>
</div>`

await writePage('/ai-agents/', renderLayout({
  route: '/ai-agents/',
  title: 'AI Agents & Vibe Coding Guide',
  description: 'How to pair Steady UI with Claude Code, Cursor, Codex, and Antigravity using /llms.txt, AI-GUIDE.md, components.json, and static JSX checks.',
  activeNav: 'agents',
  body: aiAgentsBody,
  priority: '0.9',
}))

// 9. 404.html
await writePage('/404.html', renderLayout({
  route: '/404.html',
  title: 'Page Not Found',
  description: 'The requested Steady UI documentation page could not be found.',
  activeNav: '',
  body: `<div style="padding:64px 0;text-align:center">
    <h1 class="page-title">404 — Page not found</h1>
    <p class="page-subtitle" style="margin:0 auto 24px">Use ⌘K to search across all ${studioComponents.length + notesCatalog.length} Steady UI components, or head back to the overview.</p>
    <div class="cta-row" style="justify-content:center">
      <a class="btn btn-primary" href="${href('/')}">Back to Home</a>
      <a class="btn" href="${href('/studio/')}">Explore Studio</a>
      <a class="btn" href="${href('/notes/')}">Explore Notes</a>
    </div>
  </div>`,
  priority: '0.1',
}))

// 10. Generate /llms.txt (concise llmstxt.org index)
const llmsTxt = `# Steady UI

> Opinionated, agent-first React UI system with two CSS-isolated packages: @steady-ui/studio (${studioComponents.length} desktop/AI/data/chart components, React 19) and @steady-ui/notes (${notesCatalog.length} Swiss Crisp gallery, Markdown reader, and writing components, React 18.3–19.x).

## Quick Install

- \`npm install @steady-ui/studio\` — High-density tools, AI agent workbenches, forms, data grids, 22 charts (\`--cx-*\` / \`.cx-theme\`)
- \`npm install @steady-ui/notes\` — Swiss Crisp collection gallery, GFM Markdown reader, AI companion, writing space (\`--jn-*\` / \`.jn-theme\`)

## Core Documentation

- [Home & Overview](${absUrl('/')}): Architecture, live template previews, and 10-line quick starts
- [Steady UI Studio (${studioComponents.length} Components)](${absUrl('/studio/')}): Entrypoints, per-component CSS, and categorized component catalog
- [Studio Workflow Recipes (${studioMeta.recipes.length})](${absUrl('/studio/recipes/')}): Opinionated multi-component page combinations
- [Steady UI Notes (${notesCatalog.length} Components)](${absUrl('/notes/')}): Swiss Crisp & Pure presets, gallery, reader, and writing primitives
- [Full-Page Templates (11)](${absUrl('/templates/')}): Desktop Session, Portfolio Analytics, Diff Review, Stock Workspace, Quant Research, Notes Gallery/Reader/Writing
- [AI Agents & Vibe Coding Guide](${absUrl('/ai-agents/')}): Drop-in CLAUDE.md / AGENTS.md rules and static JSX guard CLI
- [Complete Single-File Corpus (llms-full.txt)](${absUrl('/llms-full.txt')}): Full AI-GUIDE, DESIGN.md, recipes, and all component APIs

## Studio Component Highlights

${STUDIO_CATEGORY_ORDER.map((cat) => {
  const sample = studioByCategory.get(cat).slice(0, 12)
  return `- **${cat}**: ${sample.map((c) => `[${c.name}](${absUrl(`/studio/components/${c.slug}/`)})`).join(', ')}`
}).join('\n')}

## Notes Component Highlights

${notesCatalogSections.map((section) => `- **${section.title}**: ${section.items.map((i) => `[${i.english}](${absUrl(`/notes/components/${i.id}/`)})`).join(', ')}`).join('\n')}
`
await fs.writeFile(path.join(outDir, 'llms.txt'), llmsTxt)

// 11. Generate /llms-full.txt (complete agent-ingestible corpus)
const studioCompactReference = studioComponents.map((c) => {
  const props = Object.entries(c.props || {})
    .filter(([k, info]) => !HTML_GENERIC_PROPS.has(k) || info.required || 'defaultValue' in info)
    .slice(0, 18)
    .map(([k, info]) => `${k}${info.required ? '' : '?'}: ${(info.types || []).join(' | ')}${'defaultValue' in info ? ` = ${JSON.stringify(info.defaultValue)}` : ''}`)
    .join('; ')
  return `### ${c.name} (${c.title})
- URL: ${absUrl(`/studio/components/${c.slug}/`)}
- Entries: ${c.entries.join(', ')} | Style: @steady-ui/studio/${c.style.replace(/^\.\//, '')}
- Scenario: ${c.scenario}
- Avoid when: ${c.avoidWhen}
- Alternatives: ${(c.alternatives || []).join(', ')} | Recommended with: ${(c.recommendedWith || []).join(', ')}
- Props: ${props || 'Standard HTML props'}`
}).join('\n\n')

const recipesText = studioMeta.recipes.map((r) =>
  `- **${r.id}** (${r.components.join(' + ')}): ${r.guidance} [keywords: ${(r.keywords || []).join(', ')}]`
).join('\n')

const llmsFullTxt = `# Steady UI — Complete LLM Reference

Version: @steady-ui/studio@${studioPkg.version} | @steady-ui/notes@${notesPkg.version}
Canonical Site: ${siteUrl}
Repository: ${githubRepo}

---

## 1. Studio AI Guide (packages/studio/AI-GUIDE.md)

${studioAiGuide.trim()}

---

## 2. Notes AI Guide (packages/notes/AI-GUIDE.md)

${notesAiGuide.trim()}

---

## 3. Studio Design Principles (DESIGN.md)

${studioDesign.trim()}

---

## 4. Notes Design Principles (packages/notes/DESIGN.md)

${notesDesign.trim()}

---

## 5. Studio Workflow Recipes (${studioMeta.recipes.length})

${recipesText}

---

## 6. Studio Complete Component Reference (${studioComponents.length})

${studioCompactReference}
`
await fs.writeFile(path.join(outDir, 'llms-full.txt'), llmsFullTxt)

// 12. Search index, sitemap.xml, robots.txt, .nojekyll
await fs.writeFile(path.join(outDir, 'search-index.json'), JSON.stringify(searchIndex))

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapRoutes
  .filter((r) => r.route !== '/404.html')
  .map((r) => `  <url><loc>${esc(absUrl(r.route))}</loc><lastmod>${buildDate}</lastmod><changefreq>${r.changefreq}</changefreq><priority>${r.priority}</priority></url>`)
  .join('\n')}
</urlset>
`
await fs.writeFile(path.join(outDir, 'sitemap.xml'), sitemapXml)

const robotsTxt = `User-agent: *
Allow: /

Sitemap: ${absUrl('/sitemap.xml')}
# LLM Index: ${absUrl('/llms.txt')}
# LLM Full Corpus: ${absUrl('/llms-full.txt')}
`
await fs.writeFile(path.join(outDir, 'robots.txt'), robotsTxt)
await fs.writeFile(path.join(outDir, '.nojekyll'), '')

console.log(
  `Built Steady UI docs site -> ${path.relative(repoRoot, outDir)} (${sitemapRoutes.length} HTML pages, ${searchIndex.length} search items, llms.txt ${(llmsTxt.length / 1024).toFixed(1)} KB, llms-full.txt ${(llmsFullTxt.length / 1024).toFixed(1)} KB).`
)
