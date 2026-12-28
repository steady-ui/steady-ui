import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent, type ReactNode } from 'react'
import hljs from 'highlight.js/lib/core'
import bash from 'highlight.js/lib/languages/bash'
import c from 'highlight.js/lib/languages/c'
import cpp from 'highlight.js/lib/languages/cpp'
import css from 'highlight.js/lib/languages/css'
import diff from 'highlight.js/lib/languages/diff'
import go from 'highlight.js/lib/languages/go'
import java from 'highlight.js/lib/languages/java'
import javascript from 'highlight.js/lib/languages/javascript'
import json from 'highlight.js/lib/languages/json'
import markdown from 'highlight.js/lib/languages/markdown'
import plaintext from 'highlight.js/lib/languages/plaintext'
import python from 'highlight.js/lib/languages/python'
import rust from 'highlight.js/lib/languages/rust'
import scss from 'highlight.js/lib/languages/scss'
import shell from 'highlight.js/lib/languages/shell'
import sql from 'highlight.js/lib/languages/sql'
import typescript from 'highlight.js/lib/languages/typescript'
import xml from 'highlight.js/lib/languages/xml'
import yaml from 'highlight.js/lib/languages/yaml'
import { SelectionToolbar } from '../companion/selection-toolbar.js'
import { HighlightMark, type HighlightTone } from './editorial-blocks.js'
import { parseMarkdown, type MarkdownBlock, type MarkdownInline } from './markdown-parser.js'
import './markdown.css'

export type MarkdownSelection = { text: string; rect?: DOMRect }
export type MarkdownReaderProps = {
  content: string
  showToc?: boolean
  enableLightbox?: boolean
  onSelectText?: (selection: MarkdownSelection) => void
  onHighlightAction?: (tone: HighlightTone, selection: MarkdownSelection) => void
  className?: string
}

type ImageNode = Extract<MarkdownInline, { type: 'image' }>
type ImageAction = (image: ImageNode, trigger: HTMLButtonElement) => void
const calloutLabels = { note: '备注', tip: '提示', important: '重要', warning: '警告', caution: '注意' }

function createMarkdownHighlighter() {
  const highlighter = hljs.newInstance()
  const languages = { bash, c, cpp, css, diff, go, java, javascript, json, markdown, plaintext, python, rust, scss, shell, sql, typescript, xml, yaml }
  for (const [name, definition] of Object.entries(languages)) highlighter.registerLanguage(name, definition)
  return highlighter
}

const markdownHighlighter = /* @__PURE__ */ createMarkdownHighlighter()

function CodeBlock({ value, language }: Extract<MarkdownBlock, { type: 'code' }>) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const lang = language.toLowerCase()
  const highlighted = useMemo(() => {
    if (!lang || !markdownHighlighter.getLanguage(lang)) return undefined
    try {
      return markdownHighlighter.highlight(value, { language: lang, ignoreIllegals: true }).value
        .replace(/class="([^"]+)"/g, (_, classes: string) => 'class="' + classes.split(' ').map(name => 'jn-' + name).join(' ') + '"')
    }
    catch { return undefined }
  }, [value, lang])

  async function copy() {
    clearTimeout(timer.current)
    try { await navigator.clipboard.writeText(value); setStatus('copied') }
    catch { setStatus('failed') }
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setStatus('idle'), 1800)
  }

  return <div className="jn-code-block">
    <div className="jn-code-head">
      <span className="jn-mono">{language || '纯文本'}</span>
      <button type="button" className="jn-code-copy" onClick={() => void copy()} aria-label="复制代码">复制</button>
      <span className="jn-code-status" role="status">{status === 'copied' ? '已复制' : status === 'failed' ? '复制失败，可手动选择代码' : ''}</span>
    </div>
    <pre tabIndex={0} aria-label="代码">{highlighted === undefined
      ? <code>{value}</code>
      // highlight.js tokenizes source text and escapes markup before emitting spans.
      : <code dangerouslySetInnerHTML={{ __html: highlighted }} />}</pre>
  </div>
}

function Image({ image, show }: { image: ImageNode; show?: ImageAction }) {
  const media = <img src={image.url} alt={image.alt} loading="lazy" decoding="async" />
  return show ? <button type="button" className="jn-image-button" aria-label={image.alt ? '放大图片 · ' + image.alt : '放大图片'}
    aria-haspopup="dialog" onClick={event => show(image, event.currentTarget)}>{media}</button> : media
}

function renderInline(nodes: MarkdownInline[], show?: ImageAction): ReactNode {
  return nodes.map((node, key) => {
    switch (node.type) {
      case 'text': return node.value
      case 'break': return <br key={key} />
      case 'code': return <code key={key}>{node.value}</code>
      case 'strong': return <strong key={key}>{renderInline(node.children, show)}</strong>
      case 'emphasis': return <em key={key}>{renderInline(node.children, show)}</em>
      case 'strike': return <s key={key}>{renderInline(node.children, show)}</s>
      case 'highlight': return <HighlightMark key={key}>{renderInline(node.children, show)}</HighlightMark>
      case 'image': return <Image key={key} image={node} show={show} />
      case 'link': {
        const external = /^(?:https?:|[/\\]{2})/i.test(node.url)
        return <a key={key} href={node.url} title={node.title} target={external ? '_blank' : undefined}
          rel={external ? 'noopener noreferrer' : undefined}>{renderInline(node.children)}</a>
      }
    }
  })
}

function renderBlocks(blocks: MarkdownBlock[], idPrefix: string, show?: ImageAction, tight = false): ReactNode {
  return blocks.map((block, key) => {
    switch (block.type) {
      case 'heading': {
        const Heading = (['h1', 'h2', 'h3', 'h4'] as const)[block.level - 1]
        return <Heading key={key} id={idPrefix + block.id} data-jn-heading={block.id} tabIndex={-1}>{renderInline(block.children, show)}</Heading>
      }
      case 'paragraph': {
        const [first] = block.children
        if (block.children.length === 1 && first.type === 'image') return <figure key={key}>
          <Image image={first} show={show} />
          {(first.title || first.alt) && <figcaption>{first.title || first.alt}</figcaption>}
        </figure>
        const children = renderInline(block.children, show)
        return tight ? <span className="jn-list-text" key={key}>{children}</span> : <p key={key}>{children}</p>
      }
      case 'rule': return <hr key={key} />
      case 'code': return <CodeBlock key={key} {...block} />
      case 'quote': return block.callout
        ? <aside key={key} className="jn-callout" data-kind={block.callout}>
            <strong>{calloutLabels[block.callout]}</strong>{renderBlocks(block.blocks, idPrefix, show)}
          </aside>
        : <blockquote key={key}>{renderBlocks(block.blocks, idPrefix, show)}</blockquote>
      case 'list': {
        const List = block.ordered ? 'ol' : 'ul'
        return <List key={key} start={block.ordered ? block.start : undefined}>{block.items.map((item, index) =>
          <li key={index} className={item.checked === undefined ? undefined : 'jn-task'}>
            {item.checked !== undefined && <input type="checkbox" aria-label="任务状态" disabled checked={item.checked} />}
            {renderBlocks(item.blocks, idPrefix, show, !block.loose)}
          </li>)}</List>
      }
      case 'table':
        return <div key={key} className="jn-table-scroll" tabIndex={0} role="region" aria-label="Markdown 表格">
          <table><thead><tr>{block.header.map((cell, col) =>
            <th key={col} scope="col" style={{ textAlign: block.align[col] }}>{renderInline(cell, show)}</th>)}</tr></thead>
            <tbody>{block.rows.map((row, index) => <tr key={index}>{row.map((cell, col) =>
              <td key={col} style={{ textAlign: block.align[col] }}>{renderInline(cell, show)}</td>)}</tr>)}</tbody>
          </table>
        </div>
    }
  })
}

function outsideDialog(event: PointerEvent<HTMLDialogElement>) {
  const rect = event.currentTarget.getBoundingClientRect()
  return event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom
}

export function MarkdownReader({ content, showToc, enableLightbox = true, onSelectText, onHighlightAction, className }: MarkdownReaderProps) {
  const { blocks, toc } = useMemo(() => parseMarkdown(content), [content])
  const prefix = useId() + '-'
  const prose = useRef<HTMLElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const pressedOutside = useRef(false)
  const [image, setImage] = useState<ImageNode | null>(null)
  const [selection, setSelection] = useState<MarkdownSelection | null>(null)
  const clearSelection = () => setSelection(null)

  useEffect(() => {
    if (!onSelectText && !onHighlightAction) return
    const document = prose.current?.ownerDocument
    if (!document) return
    let hasSelection = false
    const clear = () => {
      if (!hasSelection) return
      hasSelection = false
      setSelection(null)
      onSelectText?.({ text: '' })
    }
    const report = () => {
      const selection = document.getSelection()
      if (!selection || selection.isCollapsed || !selection.anchorNode || !selection.focusNode
        || !prose.current?.contains(selection.anchorNode) || !prose.current.contains(selection.focusNode)) {
        clear()
        return
      }
      const text = selection.toString().trim()
      if (!text) { clear(); return }
      hasSelection = true
      const update = { text, rect: selection.getRangeAt(0).getBoundingClientRect() }
      if (onHighlightAction) setSelection(update)
      onSelectText?.(update)
    }
    document.addEventListener('selectionchange', report)
    return () => document.removeEventListener('selectionchange', report)
  }, [onHighlightAction, onSelectText])

  const showImage: ImageAction | undefined = enableLightbox ? (next, trigger) => {
    if (!dialog.current) return
    trigger.focus({ preventScroll: true })
    setImage(next)
    if (!dialog.current.open) dialog.current.showModal()
  } : undefined

  function navigateHeading(event: MouseEvent, id: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const heading = prose.current?.ownerDocument.getElementById(prefix + id)
    if (!heading) return
    event.preventDefault()
    heading.focus({ preventScroll: true })
    const reduced = heading.ownerDocument.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches
    heading.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'start' })
  }

  return <div className={['jn-markdown-reader', className].filter(Boolean).join(' ')}>
    <div className="jn-markdown-grid" data-toc={Boolean(showToc && toc.length)}>
      <article ref={prose} className="jn-prose" onClick={event => {
        const href = (event.target as Element).closest('a')?.getAttribute('href')
        if (!href?.startsWith('#')) return
        try { navigateHeading(event, decodeURIComponent(href.slice(1))) }
        catch { /* Malformed fragments retain native link behavior. */ }
      }}>{renderBlocks(blocks, prefix, showImage)}</article>
      {showToc && toc.length > 0 && <nav className="jn-markdown-toc" aria-label="文章目录">
        <strong>目录</strong>
        <ol>{toc.map(({ id, level, text }) => <li key={id} style={{ '--jn-toc-depth': level - 1 } as CSSProperties}>
          <a href={'#' + prefix + id} onClick={event => navigateHeading(event, id)}>{text || '未命名章节'}</a>
        </li>)}</ol>
      </nav>}
    </div>
    {selection && onHighlightAction && <SelectionToolbar rect={selection.rect} onDismiss={clearSelection} onHighlight={tone => {
      onHighlightAction(tone, selection)
      clearSelection()
    }} />}
    {enableLightbox && <dialog ref={dialog} className="jn-lightbox" closedby="any" aria-label="图片预览"
      onClose={() => setImage(null)}
      onPointerDown={event => { pressedOutside.current = outsideDialog(event) }}
      onPointerUp={event => {
        if (!Reflect.has(event.currentTarget, 'closedBy') && pressedOutside.current && outsideDialog(event)) event.currentTarget.close()
      }}>
      <form method="dialog"><button type="submit" autoFocus aria-label="关闭图片预览">×</button></form>
      {image && <figure><img src={image.url} alt={image.alt} />{(image.title || image.alt) && <figcaption>{image.title || image.alt}</figcaption>}</figure>}
    </dialog>}
  </div>
}
