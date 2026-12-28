import { parseMarkdown, type MarkdownBlock, type MarkdownInline } from '../reader/markdown-parser.js'

export type MarkdownStats = {
  chineseCharacters: number
  englishWords: number
  wordCount: number
  readingMinutes: number
}

function inlineText(nodes: readonly MarkdownInline[]): string {
  return nodes.map(node => {
    if ('children' in node) return inlineText(node.children)
    if (node.type === 'image') return node.title ?? node.alt
    return node.type === 'break' ? '\n' : node.value
  }).join('')
}

function blockText(blocks: readonly MarkdownBlock[]): string {
  return blocks.map(block => {
    switch (block.type) {
      case 'heading':
      case 'paragraph': return inlineText(block.children)
      case 'code': return block.value
      case 'quote': return blockText(block.blocks)
      case 'list': return block.items.map(item => blockText(item.blocks)).join('\n')
      case 'table': return [block.header, ...block.rows].map(row => row.map(inlineText).join(' ')).join('\n')
      case 'rule': return ''
    }
  }).join('\n')
}

/** Counts rendered text, including code and link labels. Reading time uses 450 Han characters or 225 Latin words per minute. */
export function countMarkdownStats(content: string): MarkdownStats {
  const prose = blockText(parseMarkdown(content).blocks).normalize('NFKC')
  const chineseCharacters = prose.match(/[\p{Unified_Ideograph}〇]/gu)?.length ?? 0
  const words = prose.match(/[\p{Script=Latin}\p{M}\d]+(?:['’\-‐‑][\p{Script=Latin}\p{M}\d]+)*/gu) ?? []
  const englishWords = words.filter(word => /\p{Script=Latin}/u.test(word)).length
  return {
    chineseCharacters,
    englishWords,
    wordCount: chineseCharacters + englishWords,
    readingMinutes: Math.ceil((chineseCharacters + 2 * englishWords) / 450),
  }
}
