type MarkdownRange = { start: number; end: number }
export type MarkdownEdit = MarkdownRange & { value: string }

export const markdownTools = [
  { id: 'h1', label: '一级标题', symbol: 'H1', group: 0 },
  { id: 'h2', label: '二级标题', symbol: 'H2', group: 0 },
  { id: 'h3', label: '三级标题', symbol: 'H3', group: 0 },
  { id: 'bold', label: '加粗', symbol: 'B', group: 1, key: 'b' },
  { id: 'italic', label: '斜体', symbol: 'I', group: 1, key: 'i' },
  { id: 'highlight', label: '高亮', symbol: '==', group: 1, key: 'h', shift: true },
  { id: 'inlineCode', label: '行内代码', symbol: '` `', group: 1, key: 'e' },
  { id: 'code', label: '代码块', symbol: '代码块', group: 1 },
  { id: 'quote', label: '引用', symbol: '引用', group: 2 },
  { id: 'callout', label: 'Callout', symbol: '备注', group: 2 },
  { id: 'list', label: '无序列表', symbol: '列表', group: 2 },
  { id: 'task', label: '任务清单', symbol: '任务', group: 2 },
  { id: 'table', label: '表格', symbol: '表格', group: 3 },
  { id: 'link', label: '链接', symbol: '链接', group: 3, key: 'k' },
  { id: 'image', label: '图片', symbol: '图片', group: 3 },
] as const

type MarkdownCommand = typeof markdownTools[number]['id']
const indent = '  '

export function replaceMarkdownRange(value: string, start: number, end: number, text: string, selectionStart = text.length, selectionEnd = selectionStart): MarkdownEdit {
  return { value: value.slice(0, start) + text + value.slice(end), start: start + selectionStart, end: start + selectionEnd }
}

function lineStart(value: string, offset: number) {
  return offset === 0 ? 0 : value.lastIndexOf('\n', offset - 1) + 1
}

function lineRange(value: string, start: number, end: number) {
  start = lineStart(value, start)
  const last = value.indexOf('\n', end > start && value[end - 1] === '\n' ? end - 1 : end)
  return { start, end: last === -1 ? value.length : last }
}

function transformLines(value: string, range: MarkdownRange, transform: (line: string) => string) {
  const { start, end } = lineRange(value, range.start, range.end)
  const text = value.slice(start, end).split('\n').map(transform).join('\n')
  return replaceMarkdownRange(value, start, end, text)
}

function wrapSelection(value: string, { start, end }: MarkdownRange, marker: string) {
  const selected = value.slice(start, end)
  if (selected.startsWith(marker) && selected.endsWith(marker) && selected.length > marker.length * 2) {
    const text = selected.slice(marker.length, -marker.length)
    return replaceMarkdownRange(value, start, end, text, 0, text.length)
  }
  if (start >= marker.length && value.slice(start - marker.length, start) === marker && value.startsWith(marker, end)
    && value[start - marker.length - 1] !== marker[0] && value[end + marker.length] !== marker[0]) {
    return replaceMarkdownRange(value, start - marker.length, end + marker.length, selected, 0, selected.length)
  }
  const content = selected.trim()
  const leading = selected.slice(0, selected.length - selected.trimStart().length)
  const trailing = content ? selected.slice(selected.trimEnd().length) : ''
  const from = leading.length + marker.length
  return replaceMarkdownRange(value, start, end, leading + marker + content + marker + trailing, from, from + content.length)
}

function backtickFence(text: string, minLength: number) {
  const size = (text.match(/`+/g) ?? []).reduce((max, run) => Math.max(max, run.length + 1), minLength)
  return '`'.repeat(size)
}

export function insertMarkdownBlock(value: string, { start, end }: MarkdownRange, body: string, from = body.length, to = from) {
  const left = value.slice(0, start)
  const right = value.slice(end)
  const before = !left || left.endsWith('\n\n') ? '' : left.endsWith('\n') ? '\n' : '\n\n'
  const after = !right || right.startsWith('\n\n') ? '' : right.startsWith('\n') ? '\n' : '\n\n'
  return replaceMarkdownRange(value, start, end, before + body + after, before.length + from, before.length + to)
}

export function escapeMarkdownLabel(value: string) {
  return value.replace(/\s*\n\s*/g, ' ').replace(/[\\[\]]/g, '\\$&')
}

export function applyMarkdownCommand(command: MarkdownCommand, value: string, range: MarkdownRange): MarkdownEdit {
  const { start, end } = range
  const text = value.slice(start, end)
  switch (command) {
    case 'h1':
    case 'h2':
    case 'h3': {
      const prefix = '#'.repeat(Number(command[1])) + ' '
      return transformLines(value, range, line => prefix + line.replace(/^ {0,3}#{1,6}(?:[ \t]+|$)/, ''))
    }
    case 'bold': return wrapSelection(value, range, '**')
    case 'italic': return wrapSelection(value, range, '*')
    case 'highlight': return wrapSelection(value, range, '==')
    case 'inlineCode': {
      const marker = backtickFence(text, 1)
      const pad = /^[ `]|[ `]$/.test(text) && /\S/.test(text) ? ' ' : ''
      const from = marker.length + pad.length
      return replaceMarkdownRange(value, start, end, marker + pad + text + pad + marker, from, from + text.length)
    }
    case 'code': {
      const marker = backtickFence(text, 3)
      const from = marker.length + 1
      return insertMarkdownBlock(value, range, marker + '\n' + text + '\n' + marker, from, from + text.length)
    }
    case 'quote': return transformLines(value, range, line => /^ {0,3}>/.test(line) ? line : '> ' + line)
    case 'callout': {
      const lines = lineRange(value, start, end)
      const body = value.slice(lines.start, lines.end).split('\n').map(line => '> ' + line.replace(/^ {0,3}>[ \t]?/, '')).join('\n')
      return insertMarkdownBlock(value, lines, '> [!NOTE]\n' + body)
    }
    case 'list': return transformLines(value, range, line => /^(?: {0,3})(?:[-+*]|\d+[.)])\s/.test(line) ? line : '- ' + line)
    case 'task': return transformLines(value, range, line => {
      const body = line.replace(/^ {0,3}(?:[-+*]|\d+[.)])[ \t]+/, '')
      return /^\[[ xX]\](?:\s|$)/.test(body) ? '- ' + body : '- [ ] ' + body
    })
    case 'table': {
      const label = text.trim().replace(/\s*\n\s*/g, ' ').replace(/\|/g, '\\|') || '项目'
      const table = `| ${label} | 内容 |\n| --- | --- |\n| 待补充 | 待补充 |`
      return insertMarkdownBlock(value, range, table, 2, 2 + label.length)
    }
    case 'link':
    case 'image': {
      const label = escapeMarkdownLabel(text || (command === 'link' ? '链接文字' : '图片描述'))
      const prefix = (command === 'image' ? '!' : '') + '[' + label + ']('
      const url = 'https://'
      return replaceMarkdownRange(value, start, end, prefix + url + ')', prefix.length, prefix.length + url.length)
    }
  }
}

export function indentMarkdown(value: string, { start, end }: MarkdownRange, outdent: boolean): MarkdownEdit {
  if (!outdent && start === end) return replaceMarkdownRange(value, start, end, indent)
  const lines = lineRange(value, start, end)
  let offset = lines.start
  let selectionStart = start
  let selectionEnd = end
  const replacement = value.slice(lines.start, lines.end).split('\n').map(line => {
    const removal = outdent ? (/^(?:\t| {1,2})/.exec(line)?.[0].length ?? 0) : 0
    const adjust = (position: number) => outdent ? -Math.min(removal, Math.max(0, position - offset)) : position >= offset ? indent.length : 0
    selectionStart += adjust(start)
    selectionEnd += adjust(end)
    offset += line.length + 1
    return outdent ? line.slice(removal) : indent + line
  }).join('\n')
  return replaceMarkdownRange(value, lines.start, lines.end, replacement, selectionStart - lines.start, selectionEnd - lines.start)
}
