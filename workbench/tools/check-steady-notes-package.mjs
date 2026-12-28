import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { checkInstalledManifest } from './package-artifact.mjs'
import { launchTestBrowser } from './test-browser.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const pkg = path.resolve(root, '../packages/notes')
const consumer = await fs.mkdtemp(path.join(os.tmpdir(), 'steady-notes-consumer-'))
const installed = path.join(consumer, 'node_modules/@steady-ui/notes')

function run(command, args, cwd = root) {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8', timeout: 120000 })
  if (result.error) throw result.error
  assert.equal(result.status, 0, result.stdout + result.stderr)
  if (args[0] === 'ssr.mjs') assert.doesNotMatch(result.stderr, /useLayoutEffect does nothing on the server/)
  return result.stdout
}

const ssr = String.raw`
import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import * as notes from '@steady-ui/notes'
import * as templates from '@steady-ui/notes/templates'

const components = {
  GalleryShell: { count: 0, children: '收藏' },
  MediaFilterBar: { items: [{ id: 'all', label: '全部' }], activeId: 'all', onChange() {}, layout: 'masonry', onLayoutChange() {} },
  MasonryGrid: { children: '卡片' },
  ArticleCard: { title: '文章', source: '来源', onClick() {} },
  VisualNoteCard: { title: '图文', media: '图片' },
  VideoCard: { title: '视频', media: '关键帧', duration: '00:42' },
  QuoteCard: { quote: '原句', source: '来源' },
  CollectionCard: { title: '专题', collage: ['图一', '图二', '图三'], count: 0 },
  ReaderShell: { children: '正文', toc: '目录', companion: '伴读' },
  ReadingProgress: {},
  MarkdownReader: { content: '## 双语标题 One', showToc: true },
  AiBriefCard: { points: [{ text: '速览' }] },
  TranscriptClip: { media: '关键帧', timestamp: '00:42', quote: '摘录' },
  HighlightMark: { children: '高亮' },
  SelectionToolbar: { onHighlight() {}, onNote() {}, onAskAi() {}, onSaveQuote() {} },
  CompanionPanel: { onAsk() {} },
  NoteCard: { title: '批注', quote: '原句', children: '笔记', tags: ['标签'] },
  MarkdownEditor: { value: '## 写作草稿\n\n一段正文。', onChange() {}, defaultMode: 'split' },
  WritingHeader: { value: { title: '草稿标题', status: 'draft', topic: '写作', tags: ['笔记'] }, onChange() {} },
  GalleryTemplate: {},
  ReaderTemplate: {},
  WritingTemplate: {},
}

const exports = new Set()
for (const name of [...Object.keys(components), 'Theme', 'useTheme', 'parseMarkdown', 'extractMarkdownToc', 'countMarkdownStats']) {
  const alias = name === 'useTheme' ? 'useNotesTheme' : 'Notes' + name[0].toUpperCase() + name.slice(1)
  if (name === 'MarkdownEditor') assert.equal(notes[name].$$typeof, Symbol.for('react.forward_ref'), name)
  else assert.equal(typeof notes[name], 'function', name)
  assert.equal(notes[alias], notes[name], alias)
  exports.add(name).add(alias)
}
assert.deepEqual(Object.keys(notes).sort(), [...exports].sort())
for (const name of ['GalleryTemplate', 'NotesGalleryTemplate', 'ReaderTemplate', 'NotesReaderTemplate', 'WritingTemplate', 'NotesWritingTemplate']) {
  assert.equal(templates[name], notes[name], 'root/subpath identity for ' + name)
}

function ContextProbe() {
  const { theme, preset } = notes.useNotesTheme()
  return h('span', null, theme + '/' + preset)
}
assert.match(renderToString(h(notes.Theme, { theme: 'dark', preset: 'pure' }, h(notes.Theme, null, h(ContextProbe)))), /dark\/pure/)
for (const [name, props] of Object.entries(components)) {
  assert.match(renderToString(h(notes.Theme, null, h(notes[name], props))), /class="jn-/)
}
assert.match(renderToString(h(templates.ReaderTemplate)), /data:image\/jpeg;base64,/)
assert.match(renderToString(h(templates.GalleryTemplate, { items: [] })), /没有找到匹配的收藏/)
const editorPreview = renderToString(h(notes.MarkdownEditor, { ...components.MarkdownEditor, mode: 'preview' }))
assert.match(editorPreview, /class="jn-editor-format"[^>]+aria-hidden="true"/)
assert.match(editorPreview, /<button[^>]+disabled=""[^>]+data-tool=/)
console.log('Node ESM · 20 components, all aliases, templates subpath')

const { blocks, toc } = notes.parseMarkdown([
  '# 中文 **Alpha**', '# 中文 Alpha', '## 中文 Alpha-2', '### 中文 Alpha', '#### [Link](/path) &amp; Code',
  '', '- [x] 完成', '  1. 有序嵌套', '     - [ ] 子任务', '- [ ] 未完成', '',
  '7. 顺序', '8. 顺序', '',
  '> [!TIP]', '> **建议**', '> > 引用中引用', '',
  '| Name | Numeric | Code |', '| :--- | ---: | :---: |', '| A\\|B | 12 | BACKTICKx\\|yBACKTICK |', '| C |', '',
  'BACKTICKBACKTICKBACKTICKtypescript', 'const html = "<script>raw</script>"', 'BACKTICKBACKTICKBACKTICK', '',
  '---', '', '![截图](images/read.png "图注")',
  '', '**a *b*** *a **b*** ~~划掉~~ ==高亮== BACKTICKBACKTICK aBACKTICKb BACKTICKBACKTICK',
  '', '[外链](https://example.org/a_(b) "说明") [坏](javascript:alert(1)) [混淆](j&#97;vascript:evil) ![坏图](data:image/svg+xml,foo)',
  '', '<script>literal</script>', '上一行  ', '下一行',
].join('\r\n'))
assert.deepEqual(toc.map(({ id, level }) => [id, level]), [
  ['中文-alpha', 1], ['中文-alpha-2', 1], ['中文-alpha-2-2', 2], ['中文-alpha-3', 3], ['link-code', 4],
])
assert.deepEqual(notes.extractMarkdownToc('# 重复\n# 重复').map(item => item.id), ['重复', '重复-2'])
const list = blocks.find(block => block.type === 'list')
assert.equal(list.items[0].checked, true)
assert.equal(list.items[1].checked, false)
assert.equal(list.items[0].blocks[1].items[0].blocks[1].items[0].checked, false)
assert.equal(blocks.find(block => block.type === 'list' && block.ordered).start, 7)
const callout = blocks.find(block => block.callout === 'tip')
assert.equal(callout.blocks[1].type, 'quote')
const table = blocks.find(block => block.type === 'table')
assert.deepEqual(table.align, ['left', 'right', 'center'])
assert.equal(table.rows[0][0][0].value, 'A|B')
assert.equal(table.rows[0][2][0].value, 'x|y')
assert.deepEqual(table.rows[1][2], [])
assert.equal(blocks.find(block => block.type === 'code').language, 'typescript')
assert.ok(blocks.some(block => block.type === 'rule'))
const image = blocks.find(block => block.children?.[0]?.type === 'image').children[0]
assert.equal(image.title, '图注')
const format = blocks.find(block => block.children?.some(node => node.type === 'strike')).children
assert.deepEqual(format.filter(node => node.type !== 'text').map(node => node.type), ['strong', 'emphasis', 'strike', 'highlight', 'code'])
assert.equal(format[0].children.at(-1).type, 'emphasis')
assert.equal(format[2].children.at(-1).type, 'strong')
assert.equal(format.at(-1).value, 'aBACKTICKb')
const links = blocks.flatMap(block => block.children ?? []).filter(node => node.type === 'link')
assert.deepEqual(links.map(node => node.url), ['/path', 'https://example.org/a_(b)'])
assert.deepEqual(notes.parseMarkdown(' \n').blocks, [])
assert.equal(notes.parseMarkdown('BACKTICKBACKTICKBACKTICKunrecognized\nplain').blocks[0].value, 'plain')
for (const kind of ['NOTE', 'TIP', 'IMPORTANT', 'WARNING', 'CAUTION']) {
  assert.equal(notes.parseMarkdown('> [!' + kind + ']\n> 内容').blocks[0].callout, kind.toLowerCase())
}

const html = renderToString(h(notes.Theme, null, h(notes.MarkdownReader, {
  content: '## 中文\n\n[外链](https://example.org)\n\n<script>literal</script>\n\n![图](/read.png "图注")\n\nBACKTICKBACKTICKBACKTICKjs\nconst text = "<img src=x>";\nBACKTICKBACKTICKBACKTICK',
  showToc: true,
})))
assert.match(html, /rel="noopener noreferrer"/)
assert.match(html, /&lt;script&gt;literal/)
assert.match(html, /<figcaption>图注<\/figcaption>/)
assert.match(html, /class="jn-hljs-keyword"/)
assert.ok(!html.includes('<img src=x>'))
assert.match(html, /data-jn-heading="中文"/)
for (const language of ['', 'unrecognized', 'ruby']) {
  const content = ['BACKTICKBACKTICKBACKTICK' + language, '<img src=x> & text', 'BACKTICKBACKTICKBACKTICK'].join('\n')
  const fallback = renderToString(h(notes.MarkdownReader, { content }))
  assert.ok(fallback.includes('<code>&lt;img src=x&gt; &amp; text</code>'), 'escaped code for ' + language)
}
const markup = ['BACKTICKBACKTICKBACKTICKhtml', '<div>text</div>', 'BACKTICKBACKTICKBACKTICK'].join('\n')
assert.match(renderToString(h(notes.MarkdownReader, { content: markup })), /class="jn-hljs-tag"/)
console.log('Markdown · nested tasks, alignment, escaping, media, slugs, code and callouts')
`.replaceAll('BACKTICK', String.fromCharCode(96))

const strictSource = `
import { createRef } from 'react'
import '@steady-ui/notes/styles.css'
import * as Notes from '@steady-ui/notes'
import { NotesGalleryTemplate, ReaderTemplate } from '@steady-ui/notes/templates'

const document: Notes.NotesReaderDocument = { title: '标题', content: '# 标题' }
const items: readonly Notes.NotesCollectionItem[] = [{ id: 'a', title: '条目', kind: 'article', document }]
const parsed: Notes.MarkdownDocument = Notes.NotesParseMarkdown(document.content)
export const usage = <Notes.Theme preset="swiss" theme="dark">
  <NotesGalleryTemplate items={items} onOpenItem={item => item.title} />
  <ReaderTemplate document={document} onAsk={async question => question} onAddNote={note => note.quote} />
  <Notes.NotesMarkdownReader content={document.content} onHighlightAction={(tone, selection) => [tone, selection.text]} />
  <Notes.NotesReadingProgress value={50} />
  <Notes.NoteCard title={parsed.toc[0].text} tags={['标签']} />
  <Notes.MarkdownEditor ref={createRef<Notes.MarkdownEditorHandle>()} value={document.content} onChange={() => {}} />
</Notes.Theme>
// @ts-expect-error the preset contract is closed
export const unsupported = <Notes.NotesTheme preset="vintage" />
`

async function checkHydration(css) {
  // Resolve both renderers inside the consuming project, including its React version.
  const fixture = `
    import { createElement as h, useRef, useState } from 'react'
    import { MarkdownEditor, Theme } from '@steady-ui/notes'
    export function App() {
      const editor = useRef(null)
      const [value, onChange] = useState('草稿')
      return h(Theme, null,
        h('button', { onClick: () => editor.current.replaceMarkdown(0, value.length, '## 校对完成') }, '替换草稿'),
        h(MarkdownEditor, { ref: editor, value, onChange, defaultMode: 'split' }))
    }
  `
  await fs.writeFile(path.join(consumer, 'app.mjs'), fixture)
  await fs.writeFile(path.join(consumer, 'render.mjs'), `
    import { createElement } from 'react'
    import { renderToString } from 'react-dom/server'
    import { App } from './app.mjs'
    process.stdout.write(renderToString(createElement(App)))
  `)
  const html = run(process.execPath, ['render.mjs'], consumer)
  const entry = path.join(consumer, 'hydrate.mjs')
  await fs.writeFile(entry, `
    import { createElement } from 'react'
    import { hydrateRoot } from 'react-dom/client'
    import { App } from './app.mjs'
    hydrateRoot(document.getElementById('root'), createElement(App), {
      onRecoverableError: error => console.error(error.message)
    })
  `)
  const result = await build({
    root: consumer, configFile: false, logLevel: 'error',
    define: { 'process.env.NODE_ENV': '"production"' },
    build: { write: false, lib: { entry, name: 'Hydration', formats: ['iife'] } },
  })
  const [bundle] = [result].flat()
  const script = bundle.output.find(chunk => chunk.type === 'chunk' && chunk.isEntry)
  assert.ok(script, 'Missing browser entry for hydration')
  const browser = await launchTestBrowser()
  try {
    const page = await browser.newPage()
    page.setDefaultTimeout(6000)
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
    await page.setContent('<!doctype html><div id="root">' + html + '</div>')
    await page.addStyleTag({ content: css })
    const input = page.getByRole('textbox', { name: 'Markdown 正文' })
    const serverNode = await input.elementHandle()
    assert.equal(await input.inputValue(), '草稿')
    await page.addScriptTag({ content: script.code })
    await page.getByRole('button', { name: '替换草稿' }).click()
    const preview = page.getByRole('region', { name: 'Markdown 预览' })
    await preview.getByRole('heading', { name: '校对完成' }).waitFor()
    assert.equal(await input.inputValue(), '## 校对完成')
    await input.fill('## 继续编辑')
    await preview.getByRole('heading', { name: '继续编辑' }).waitFor()
    assert.ok(await input.evaluate((node, previous) => node === previous, serverNode))
    assert.deepEqual(errors, [])
    console.log('Editor hydration, imperative ref and live preview passed.')
  } finally {
    await browser.close()
  }
}

async function checkConsumerBundle() {
  const entry = path.join(consumer, 'bundle.mjs')
  await fs.writeFile(entry, `export { ArticleCard, MarkdownReader } from '@steady-ui/notes'\n`)
  const result = await build({
    root: consumer,
    configFile: false,
    logLevel: 'error',
    build: {
      write: false,
      lib: { entry, formats: ['es'] },
      rollupOptions: { external: id => id === 'react' || id.startsWith('react/') },
    },
  })
  const languages = new Set()
  let bytes = 0
  const chunks = (Array.isArray(result) ? result : [result]).flatMap(bundle => bundle.output)
  for (const chunk of chunks) {
    if (chunk.type !== 'chunk') continue
    assert.doesNotMatch(chunk.code, /data:image\/jpeg;base64,|jn-page-template/)
    bytes += Buffer.byteLength(chunk.code)
    for (const id of Object.keys(chunk.modules)) {
      const language = id.match(/\/highlight\.js\/(?:es|lib)\/languages\/([\w-]+)\.js$/)?.[1]
      if (language) languages.add(language)
    }
  }
  assert.deepEqual([...languages].sort(), [
    'bash', 'c', 'cpp', 'css', 'diff', 'go', 'java', 'javascript', 'json', 'markdown', 'plaintext', 'python', 'rust',
    'scss', 'shell', 'sql', 'typescript', 'xml', 'yaml',
  ])
  console.log('Vite consumer · ' + bytes + ' bytes of JS, 19 grammars, no templates or sample media')
}

try {
  const supplied = process.argv.slice(2).find(arg => !arg.startsWith('--'))
  const react18 = process.argv.includes('--react18')
  let archive
  if (supplied) archive = path.resolve(supplied)
  else {
    run(process.execPath, [path.join(root, 'tools/build-steady-notes.mjs')])
    const [{ filename }] = JSON.parse(run('npm', ['pack', '--ignore-scripts', '--json', '--cache', path.join(consumer, 'npm-cache'), '--pack-destination', consumer], pkg))
    archive = path.join(consumer, filename)
  }
  const sha = createHash('sha256').update(await fs.readFile(archive)).digest('hex')
  console.log(path.basename(archive) + ' · SHA-256 ' + sha)

  await fs.writeFile(path.join(consumer, 'package.json'), JSON.stringify({
    private: true, type: 'module',
    dependencies: { '@steady-ui/notes': 'file:./notes.tgz',
      react: react18 ? '18.3.1' : '19.3.1', 'react-dom': react18 ? '18.3.1' : '19.3.1',
      '@types/react': react18 ? '18.3.32' : '19.3.0', '@types/react-dom': react18 ? '18.3.7' : '19.3.0' },
  }))
  await fs.copyFile(archive, path.join(consumer, 'notes.tgz'))
  run('npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund', '--prefer-offline'], consumer)
  console.log('Notes consumer · React ' + (react18 ? '18.3.1' : '19.3.1'))
  const manifest = checkInstalledManifest(pkg, installed)
  assert.deepEqual(Object.keys(manifest.dependencies), ['highlight.js'])
  assert.deepEqual(Object.keys(manifest.peerDependencies).sort(), ['react', 'react-dom'])
  for (const name of await fs.readdir(installed, { recursive: true })) {
    assert.doesNotMatch(name, /(?:^|\/)gallery\//)
    if (!/\.(?:js|css|ts)$/.test(name)) continue
    const content = await fs.readFile(path.join(installed, name), 'utf8')
    assert.doesNotMatch(content, /@steady-ui\/studio|packages\/studio|board-ui|workbench\//)
    if (name.endsWith('.css')) assert.doesNotMatch(content, /--cx-|\.cx-|(?:^|[{}])\s*(?::root|body|html)(?:\W|$)/)
  }
  const css = await fs.readFile(path.join(installed, 'dist/styles.css'), 'utf8')
  for (const selector of ['.jn-theme', '.jn-prose', '.jn-card', '.jn-reader-shell', '.jn-companion-panel', '.jn-page-template']) {
    assert.ok(css.includes(selector), selector)
  }

  await fs.writeFile(path.join(consumer, 'ssr.mjs'), ssr)
  console.log(run(process.execPath, ['ssr.mjs'], consumer).trim())
  await fs.writeFile(path.join(consumer, 'consumer.tsx'), strictSource)
  for (const [module, moduleResolution] of [['ESNext', 'Bundler'], ['NodeNext', 'NodeNext']]) {
    await fs.writeFile(path.join(consumer, 'tsconfig.json'), JSON.stringify({
      compilerOptions: {
        module, moduleResolution, target: 'ES2022', lib: ['ES2022', 'DOM', 'DOM.Iterable'], jsx: 'react-jsx',
        strict: true, skipLibCheck: false, noEmit: true, noUncheckedSideEffectImports: true, types: ['react', 'react-dom'],
      },
      files: ['consumer.tsx'],
    }))
    run(path.join(root, 'node_modules/.bin/tsc'), ['-p', 'tsconfig.json'], consumer)
    console.log('TypeScript · ' + moduleResolution + ' strict passed')
  }
  await checkConsumerBundle()
  if (process.argv.includes('--browser')) await checkHydration(css)
  console.log('Packed package and style boundaries passed.')
} finally {
  await fs.rm(consumer, { recursive: true, force: true })
}
