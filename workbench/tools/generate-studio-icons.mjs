import fs from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { fileURLToPath, pathToFileURL } from 'node:url'

const toolsDir = path.dirname(fileURLToPath(import.meta.url))
const workbenchDir = path.resolve(toolsDir, '..')
const repoRoot = path.resolve(workbenchDir, '..')
const srcDir = path.join(repoRoot, 'packages/studio/src')
const lucidePkg = JSON.parse(await fs.readFile(path.join(workbenchDir, 'node_modules/lucide-react/package.json'), 'utf8'))
const lucideDir = path.join(workbenchDir, 'node_modules/lucide-react/dist/esm/icons')

// Canonical name -> Lucide ISC icon filename (without .mjs).
export const ICON_MAP = {
  // Agent & chat workflow icons (45)
  activity: 'activity',
  arrowDown: 'arrow-down',
  atSign: 'at-sign',
  chat: 'message-square',
  check: 'check',
  chevronDown: 'chevron-down',
  chevronLeft: 'chevron-left',
  chevronRight: 'chevron-right',
  chevronUp: 'chevron-up',
  circleHelp: 'circle-question-mark',
  circleStop: 'circle-stop',
  circleX: 'circle-x',
  clock: 'clock',
  codexSteer: 'corner-down-right',
  copy: 'copy',
  cornerUpRight: 'corner-up-right',
  editPencil: 'pencil',
  file: 'file',
  fileCode: 'file-code',
  fileDiff: 'file-diff',
  fileText: 'file-text',
  gitFork: 'git-fork',
  globe: 'globe',
  gripVertical: 'grip-vertical',
  link: 'link',
  list: 'list',
  listPlus: 'list-plus',
  listTodo: 'list-todo',
  moreHorizontal: 'ellipsis',
  paperclip: 'paperclip',
  pencil: 'pencil',
  plus: 'plus',
  rotateCcw: 'rotate-ccw',
  search: 'search',
  squareTerminal: 'square-terminal',
  subagent: 'bot',
  terminal: 'terminal',
  thumbsDown: 'thumbs-down',
  thumbsUp: 'thumbs-up',
  trash: 'trash',
  trash2: 'trash-2',
  warning: 'triangle-alert',
  wrench: 'wrench',
  x: 'x',
  zap: 'zap',

  // Extra common-icons (8 -> 53 total in ./icons/common)
  home: 'house',
  folder: 'folder',
  history: 'history',
  settings: 'settings',
  ellipsis: 'ellipsis',
  reload: 'refresh-cw',
  arrowLeft: 'arrow-left',
  arrowRight: 'arrow-right',

  // Composer action icons
  voice5BarsSoundwave: 'audio-lines',
  play: 'circle-play',

  // Desktop template icons
  folders: 'folders',
  gitBranch: 'git-branch',
  layoutGrid: 'layout-grid',
  folderOpen: 'folder-open',
  sidebar: 'panel-left',
  panelRight: 'panel-right',
  composeEditSquare: 'square-pen',
  bell: 'bell',
  share: 'share',
  slidersHorizontal: 'sliders-horizontal',
  thumbs: 'thumbs-up',
  soundOnReadOutLoudSpeaker: 'volume-2',
  mic: 'mic',
  shieldAlert: 'shield-alert',
  undo2: 'undo-2',
  circle: 'circle',
  circleDashed: 'circle-dashed',
  sun: 'sun',
  moon: 'moon',

  // Referenced across examples, gallery & tests
  agent: 'bot',
  archive: 'archive',
  branch: 'git-branch',
  chrome: 'compass',
  close: 'x',
  code: 'code',
  codex: 'sparkles',
  edit: 'square-pen',
  github: 'git-branch',
  googleCalendar: 'calendar',
  image: 'image',
  lightbulb20: 'lightbulb',
  paperclipAttach: 'paperclip',
  pin: 'pin',
  record: 'circle-dot',
  shield: 'shield',
  signature: 'signature',
  spark: 'sparkle',
  sparkle: 'sparkles',
  targetWithArrow: 'target',

  // Curated workbench essentials
  alertCircle: 'circle-alert',
  arrowUp: 'arrow-up',
  arrowUpRight: 'arrow-up-right',
  barChart: 'chart-bar',
  bookOpen: 'book-open',
  bookmark: 'bookmark',
  box: 'box',
  briefcase: 'briefcase',
  bug: 'bug',
  calendar: 'calendar',
  checkCircle: 'circle-check',
  cloud: 'cloud',
  columns: 'columns-2',
  command: 'command',
  compass: 'compass',
  cpu: 'cpu',
  database: 'database',
  download: 'download',
  externalLink: 'external-link',
  eye: 'eye',
  eyeOff: 'eye-off',
  filter: 'funnel',
  flag: 'flag',
  flame: 'flame',
  gitCommit: 'git-commit-horizontal',
  gitMerge: 'git-merge',
  gitPullRequest: 'git-pull-request',
  hash: 'hash',
  helpCircle: 'circle-question-mark',
  inbox: 'inbox',
  info: 'info',
  key: 'key',
  keyboard: 'keyboard',
  layers: 'layers',
  layoutList: 'layout-list',
  lineChart: 'chart-line',
  loader: 'loader',
  lock: 'lock',
  logIn: 'log-in',
  logOut: 'log-out',
  mail: 'mail',
  maximize: 'maximize-2',
  menu: 'menu',
  messageCircle: 'message-circle',
  minimize: 'minimize-2',
  minus: 'minus',
  monitor: 'monitor',
  moreVertical: 'ellipsis-vertical',
  package: 'package',
  palette: 'palette',
  pause: 'pause',
  pieChart: 'chart-pie',
  plug: 'plug',
  printer: 'printer',
  redo2: 'redo-2',
  refresh: 'refresh-cw',
  rocket: 'rocket',
  save: 'save',
  scissors: 'scissors',
  send: 'send',
  server: 'server',
  shieldCheck: 'shield-check',
  sidebarClose: 'panel-left-close',
  sidebarOpen: 'panel-left-open',
  sparkles: 'sparkles',
  squareCheck: 'square-check',
  star: 'star',
  table: 'table',
  tag: 'tag',
  trendingDown: 'trending-down',
  trendingUp: 'trending-up',
  unlock: 'lock-open',
  upload: 'upload',
  user: 'user',
  users: 'users',
  video: 'video',
  volume2: 'volume-2',
  volumeX: 'volume-x',
  wand: 'wand-sparkles',
  workflow: 'workflow',
}

const AGENT_NAMES = `activity arrowDown atSign chat check chevronDown chevronLeft chevronRight chevronUp
circleHelp circleStop circleX clock codexSteer copy cornerUpRight editPencil file fileCode fileDiff
fileText gitFork globe gripVertical link list listPlus listTodo moreHorizontal paperclip pencil plus
rotateCcw search squareTerminal subagent terminal thumbsDown thumbsUp trash trash2 warning wrench x zap`.split(/\s+/)

const COMMON_NAMES = [...AGENT_NAMES, 'home', 'folder', 'history', 'settings', 'ellipsis', 'reload', 'arrowLeft', 'arrowRight']

const COMPOSER_ACTION_NAMES = ['codexSteer', 'voice5BarsSoundwave', 'play']

const DESKTOP_NAMES = [
  'home', 'folders', 'history', 'atSign', 'gitBranch', 'layoutGrid', 'folderOpen', 'sidebar', 'panelRight',
  'composeEditSquare', 'bell', 'search', 'share', 'slidersHorizontal', 'copy', 'thumbs',
  'soundOnReadOutLoudSpeaker', 'mic', 'globe', 'fileDiff', 'shieldAlert', 'arrowLeft', 'arrowRight',
  'chevronDown', 'chevronRight', 'ellipsis', 'plus', 'undo2', 'circle', 'circleDashed', 'sun', 'moon',
]

const ADD_MENU_EXAMPLE_NAMES = [
  'folder', 'github', 'googleCalendar', 'lightbulb20', 'paperclipAttach', 'record', 'signature', 'targetWithArrow', 'chrome',
]

async function resolveLucideSvg(lucideName, strokeWidth = 1.85) {
  let target = lucideName
  for (let depth = 0; depth < 4; depth++) {
    const file = path.join(lucideDir, target + '.mjs')
    const content = await fs.readFile(file, 'utf8')
    const reexport = content.match(/from\s+['"]\.\/([^'"]+)\.mjs['"]/)
    if (reexport && !content.includes('__iconData')) {
      target = reexport[1]
      continue
    }
    const mod = await import(pathToFileURL(file).href)
    const nodes = mod.__iconData?.node
    if (!Array.isArray(nodes)) throw new Error('Missing __iconData.node in ' + target)
    const inner = nodes.map(([tag, attrs]) => {
      const pairs = Object.entries(attrs)
        .filter(([k]) => k !== 'key')
        .map(([k, v]) => `${k}="${String(v).replace(/"/g, '&quot;')}"`)
        .join(' ')
      return `<${tag} ${pairs}/>`
    }).join('')
    return {
      slug: target,
      svg: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`,
    }
  }
  throw new Error('Could not resolve lucide icon: ' + lucideName)
}

const resolvedBySlug = new Map()
const iconEntries = []
for (const [name, lucideName] of Object.entries(ICON_MAP)) {
  const { slug, svg } = await resolveLucideSvg(lucideName)
  if (!resolvedBySlug.has(slug)) resolvedBySlug.set(slug, svg)
  iconEntries.push({ name, asset: slug, width: 24, height: 24 })
}
iconEntries.sort((a, b) => a.name.localeCompare(b.name))

const assetsObject = Object.fromEntries(
  [...resolvedBySlug.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([slug, svg]) => [slug, { svg, monochrome: true }]),
)

const digest = createHash('sha256')
  .update(JSON.stringify({ icons: iconEntries, assets: assetsObject }))
  .digest('hex')

// 1. packages/studio/src/tokens/icon-registry.ts
const registrySource = `// Generated by workbench/tools/generate-studio-icons.mjs from lucide-react@${lucidePkg.version} (ISC License).
export type SteadyIconAsset = { svg: string; monochrome: boolean }
export type SteadyIconResource = { name: string; asset: string; width: number; height: number }

export const steadyIconSource = {
  version: ${JSON.stringify(lucidePkg.version)},
  build: 'lucide-isc',
  registry: 'lucide-react',
  sha256: ${JSON.stringify(digest)},
} as const

export const steadyIconList: readonly SteadyIconResource[] = ${JSON.stringify(iconEntries)}

export const steadyIconAssets: Record<string, SteadyIconAsset> = ${JSON.stringify(assetsObject)}
`
await fs.writeFile(path.join(srcDir, 'tokens/icon-registry.ts'), registrySource)

const svgFor = (name) => assetsObject[iconEntries.find((i) => i.name === name).asset].svg

// 2. packages/studio/src/common-icons.tsx (individually tree-shakeable named exports)
const commonLines = [
  `// Generated by workbench/tools/generate-studio-icons.mjs from lucide-react@${lucidePkg.version} (ISC License).`,
  '// Each named export embeds only its own SVG so unused icons tree-shake away cleanly.',
  "import { IconGlyph } from './tokens/icon-glyph'",
  "import type { ComponentProps } from 'react'",
  "type Props = Omit<ComponentProps<typeof IconGlyph>, 'asset'>",
]
for (const name of COMMON_NAMES) {
  const symbol = name[0].toUpperCase() + name.slice(1) + 'Icon'
  commonLines.push(
    `export function Steady${symbol}(props: Props) {`,
    `  return <IconGlyph {...props} asset={${JSON.stringify({ svg: svgFor(name), monochrome: true })}} />`,
    '}',
    `export { Steady${symbol} as ${symbol} }`,
  )
}
await fs.writeFile(path.join(srcDir, 'common-icons.tsx'), commonLines.join('\n') + '\n')

// 3. packages/studio/src/blocks/agent-chat/agent-icon.tsx (compact 45-icon closed set)
const agentAssets = Object.fromEntries(AGENT_NAMES.map((name) => [name, { svg: svgFor(name), monochrome: true }]))
const agentIconSource = `// Generated by workbench/tools/generate-studio-icons.mjs from lucide-react@${lucidePkg.version} (ISC License).
import type { ComponentProps } from 'react'
import { IconGlyph } from '../../tokens/icon-glyph'

const assets = ${JSON.stringify(agentAssets)} as const

export type AgentIconName = keyof typeof assets

/** Compact static icon subset for Agent chat components without loading the full public registry. */
export function AgentIcon({ name, ...props }: Omit<ComponentProps<typeof IconGlyph>, 'asset'> & { name: AgentIconName }) {
  return <IconGlyph {...props} asset={assets[name]} />
}
`
await fs.writeFile(path.join(srcDir, 'blocks/agent-chat/agent-icon.tsx'), agentIconSource)

// 4. packages/studio/src/blocks/composer-action-icons.tsx
const composerSources = Object.fromEntries(COMPOSER_ACTION_NAMES.map((name) => [name, 'lucide:' + ICON_MAP[name]]))
const composerSvgs = Object.fromEntries(COMPOSER_ACTION_NAMES.map((name) => [name, svgFor(name)]))
const composerActionSource = `// Generated by workbench/tools/generate-studio-icons.mjs from lucide-react@${lucidePkg.version} (ISC License).
/** Default action glyphs for the Composer submit/voice button; hosts can override via actionIcon. */
export const composerActionIconSources = ${JSON.stringify(composerSources, null, 2)} as const

const icons = ${JSON.stringify(composerSvgs, null, 2)} as const

export function ComposerActionIcon({ name }: { name: keyof typeof icons }) {
  return <span aria-hidden="true" style={{ display: 'inline-flex', width: 16, height: 16 }} dangerouslySetInnerHTML={{ __html: icons[name] }} />
}
`
await fs.writeFile(path.join(srcDir, 'blocks/composer-action-icons.tsx'), composerActionSource)

// 5. packages/studio/src/templates/desktop-icons.tsx
const desktopSources = Object.fromEntries(DESKTOP_NAMES.map((name) => [name, 'lucide:' + ICON_MAP[name]]))
const desktopSvgs = Object.fromEntries(DESKTOP_NAMES.map((name) => [name, svgFor(name)]))
const avatarSvg = (bg, fg, label) =>
  'data:image/svg+xml,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><rect width="32" height="32" rx="16" fill="${bg}"/><text x="16" y="21" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="13" font-weight="600" fill="${fg}">${label}</text></svg>`,
  )
const desktopIconsSource = `// Generated by workbench/tools/generate-studio-icons.mjs from lucide-react@${lucidePkg.version} (ISC License).
import type { CSSProperties } from 'react'

export const desktopIconSources = ${JSON.stringify(desktopSources, null, 2)} as const

const glyphs = ${JSON.stringify(desktopSvgs, null, 2)} as const

export function DesktopIcon({ name, size = 20, style }: { name: keyof typeof glyphs; size?: number; style?: CSSProperties }) {
  return <span className="cx-desktop-glyph" aria-hidden="true" style={{ width: size, height: size, ...style }} dangerouslySetInnerHTML={{ __html: glyphs[name] }} />
}

/** Neutral SVG monogram avatar for template demos. */
export const desktopAvatar = ${JSON.stringify(avatarSvg('#2b3240', '#f3f5f8', 'S'))}
`
await fs.writeFile(path.join(srcDir, 'templates/desktop-icons.tsx'), desktopIconsSource)

// 6. packages/studio/src/templates/desktop-media.json (clean SVG avatars, zero personal photos)
const desktopMedia = {
  source: 'steady-ui-svg-avatars',
  assets: {
    personal: { uri: avatarSvg('#1e293b', '#f8fafc', 'A') },
    agentOne: { uri: avatarSvg('#1d4ed8', '#eff6ff', '1') },
    agentTwo: { uri: avatarSvg('#0f766e', '#f0fdfa', '2') },
    agentThree: { uri: avatarSvg('#b45309', '#fffbeb', '3') },
  },
}
await fs.writeFile(path.join(srcDir, 'templates/desktop-media.json'), JSON.stringify(desktopMedia, null, 2) + '\n')

// 7. packages/studio/src/examples/composer-add-menu-example-icons.tsx
const addMenuSvgs = Object.fromEntries(ADD_MENU_EXAMPLE_NAMES.map((name) => [name, svgFor(name)]))
const addMenuExampleSource = `// Generated by workbench/tools/generate-studio-icons.mjs from lucide-react@${lucidePkg.version} (ISC License).
const svgByName = ${JSON.stringify(addMenuSvgs, null, 2)} as const

export function AddMenuExampleIcon({ name }: { name: keyof typeof svgByName }) {
  return <span className="cx-add-menu-demo-icon" aria-hidden="true" dangerouslySetInnerHTML={{ __html: svgByName[name] }} />
}
`
await fs.writeFile(path.join(srcDir, 'examples/composer-add-menu-example-icons.tsx'), addMenuExampleSource)

console.log(`Generated Studio ISC Lucide icon modules (${iconEntries.length} icons, ${resolvedBySlug.size} unique SVGs, lucide-react@${lucidePkg.version}).`)
