import { useSteadyText } from '../tokens/locale'
import { Children, Fragment, cloneElement, isValidElement, useEffect, useState } from 'react'
import type { ReactNode, ReactElement } from 'react'
import { SteadyCopy } from './copy'
import { parseMarkdown, type MarkdownBlock, type MarkdownInline } from './markdown-inline'
import classes from '../generated/markdown-classes.generated.json'
import assets from '../generated/copy-assets.generated.json'
import { useSteadyPortalTheme } from '../tokens/theme'
import './content.css'
import '../generated/content-styles.generated.css'

export function SteadyCodeBlock({ text, language, filename, wrap = false }: { text: string; language?: string; filename?: string; wrap?: boolean }) {
  const translate = useSteadyText()
  // CSS-only hosts (including the gallery) inherit their local color scheme.
  // Only an explicit provider should establish a nested light/dark boundary.
  const theme = useSteadyPortalTheme()['data-theme']
  const [highlight, setHighlight] = useState<{ text: string; language?: string; html: string }>()
  useEffect(() => {
    if (language?.trim().toLowerCase() === 'plaintext') return
    let disposed = false
    const timer = setTimeout(() => { import('./code-highlighting').then(module => {
      const html = module.highlightSteadyCode(text, language)
      if (!disposed) setHighlight({ text, language, html })
    }).catch(() => {}) }, 0)
    return () => { disposed = true; clearTimeout(timer) }
  }, [text, language])
  const html = highlight?.text === text && highlight.language === language ? highlight.html : undefined
  return <div className={['cx-code-block cx-code-surface cx-code-background', theme].filter(Boolean).join(' ')} data-theme={theme} data-cx-source-theme data-code-block data-markdown-copy="code-block">
    <div className="cx-code-actionbar" data-markdown-copy="exclude" contentEditable={false}>
      {filename != null || language != null ? <svg aria-hidden="true" focusable="false" width={assets.code.canvas.width} height={assets.code.canvas.height} viewBox={assets.code.canvas.viewBox} dangerouslySetInnerHTML={{ __html: assets.code.body }} /> : null}
      <div className="cx-code-title">{filename ?? language}</div><div className="cx-code-trailing"><div className="cx-code-controls" data-code-block-controls role="presentation"><SteadyCopy key={text} text={text} variant="toolbar" iconOnly label={translate('Copy code', "复制代码")} /></div></div>
    </div><div className="cx-code-source" data-code-block-source dir="ltr" data-wrap={wrap || undefined}>
      <code className="cx-code-content" data-wrap={wrap || undefined}>{html !== undefined ? <span dangerouslySetInnerHTML={{ __html: html }} /> : <span>{text}</span>}</code>
    </div></div>
}

const tagClasses: Record<string, string> = { p: classes.Paragraph, h1: classes.Heading, h2: classes.Heading, h3: classes.Heading,
  h4: classes.Heading, h5: classes.Heading, h6: classes.Heading, li: classes.ListItem, ul: `${classes.List} ${classes.UnorderedList}`,
  ol: `${classes.List} ${classes.OrderedList}`, blockquote: classes.Blockquote, hr: classes.HorizontalRule, a: classes.ExternalMarkdownLink,
  table: classes.Table, thead: classes.TableStickyHeader, tbody: classes.TableBody, tr: classes.TableRow, th: classes.TableHeaderCell, td: classes.TableCell }
/** Intrinsic elements receive the source roles. */
function markdownChildren(children: ReactNode, inPre = false): ReactNode {
  return Children.map(children, child => {
    if (!isValidElement(child)) return child
    const element = child as ReactElement<{ className?: string; children?: ReactNode }>
    if (element.type === Fragment) return cloneElement(element, { children: markdownChildren(element.props.children, inPre) })
    if (typeof element.type !== 'string') return element
    const tag = element.type, role = tag === 'code' && !inPre ? classes.InlineCode : tagClasses[tag]
    return cloneElement(element, { className: [role, element.props.className].filter(Boolean).join(' ') || undefined,
      children: markdownChildren(element.props.children, inPre || tag === 'pre') })
  })
}

function renderInline(nodes: MarkdownInline[]): ReactNode {
  return nodes.map((node, key) => {
    if (typeof node === 'string') return node
    switch (node.type) {
      case 'code': return <code key={key}>{node.text}</code>
      case 'break': return <br key={key} />
      case 'link': {
        const label = renderInline(node.children)
        if (!node.href) return <Fragment key={key}>{label}</Fragment>
        return <a key={key} href={node.href} title={node.title} target={node.external ? '_blank' : undefined}
          rel={node.external ? 'noopener noreferrer' : undefined}>{label}</a>
      }
      default: return <node.type key={key}>{renderInline(node.children)}</node.type>
    }
  })
}

function renderBlocks(blocks: MarkdownBlock[], translate: ReturnType<typeof useSteadyText>): ReactNode {
  return blocks.map((block, key) => {
    switch (block.type) {
      case 'heading': {
        const Heading = `h${block.level}` as const
        return <Heading key={key}>{renderInline(block.children)}</Heading>
      }
      case 'paragraph': return <p key={key}>{renderInline(block.children)}</p>
      case 'rule': return <hr key={key} />
      case 'quote': return <blockquote key={key}>{renderBlocks(block.blocks, translate)}</blockquote>
      case 'code': return <div key={key} className={classes.CodeBlock}>
        <SteadyCodeBlock text={block.text} language={block.language} />
      </div>
      case 'list': {
        const List = block.ordered ? 'ol' : 'ul'
        const tasksOnly = block.items.every(item => item.checked !== undefined)
        return <List key={key} start={block.start === 1 ? undefined : block.start} className={tasksOnly ? classes.TaskList : undefined}>
          {block.items.map((item, index) => <li key={index} className={item.checked === undefined ? undefined : classes.TaskListItem}>
            {item.checked === undefined ? renderBlocks(item.blocks, translate) : <>
              <input type="checkbox" checked={item.checked} disabled readOnly aria-label={translate("Task completion", "任务完成状态")} />
              <div data-markdown-list-item-content="">{renderBlocks(item.blocks, translate)}</div>
            </>}
          </li>)}
        </List>
      }
      case 'table': return <div key={key} className={classes.TableContainer}>
        <div className={classes.TableScroller} role="region" aria-label={translate("Markdown table", "Markdown 表格")} tabIndex={0}>
          <table>
            <thead><tr>{block.header.map((cell, index) => <th key={index} scope="col" align={block.align[index]}>{renderInline(cell)}</th>)}</tr></thead>
            <tbody>{block.rows.map((row, index) => <tr key={index}>
              {row.map((cell, column) => <td key={column} align={block.align[column]}>{renderInline(cell)}</td>)}
            </tr>)}</tbody>
          </table>
        </div>
      </div>
    }
  })
}

/** JSX takes precedence when supplied, including an explicit null. */
export function SteadyMarkdown({ children, content, tone, textStyle }: { children?: ReactNode; content?: string;
  tone?: 'inherit' | 'tertiary' | 'user-message'; textStyle?: 'inherit' | 'base' | 'large' | 'small' | 'assistant-message'
}) {
  const translate = useSteadyText()
  const usesContent = children === undefined && content !== undefined
  return <div className="cx-markdown" data-markdown-content={usesContent ? '' : undefined}
    data-markdown-text-tone={tone} data-markdown-text-style={textStyle}>
    {markdownChildren(usesContent ? renderBlocks(parseMarkdown(content), translate) : children)}
  </div>
}
