type MarkdownFormat = 'strong' | 'em' | 'del'

export type MarkdownInline = string
  | { type: 'code'; text: string }
  | { type: 'break' }
  | { type: MarkdownFormat; children: MarkdownInline[] }
  | { type: 'link'; children: MarkdownInline[]; href?: string; title?: string; external: boolean }

type MarkdownAlignment = 'left' | 'center' | 'right' | undefined
type MarkdownListItem = { checked?: boolean; blocks: MarkdownBlock[] }
export type MarkdownBlock =
  | { type: 'heading'; level: 1 | 2 | 3 | 4; children: MarkdownInline[] }
  | { type: 'paragraph'; children: MarkdownInline[] }
  | { type: 'code'; text: string; language?: string }
  | { type: 'rule' }
  | { type: 'quote'; blocks: MarkdownBlock[] }
  | { type: 'list'; ordered: boolean; start?: number; items: MarkdownListItem[] }
  | { type: 'table'; align: MarkdownAlignment[]; header: MarkdownInline[][]; rows: MarkdownInline[][][] }

const escapes = /\\([!-/:-@[-`{-~])/g
const namedEntities = new Map([
  ['amp', '&'], ['lt', '<'], ['gt', '>'], ['quot', '"'], ['apos', "'"], ['nbsp', '\u00a0'],
  ['colon', ':'], ['tab', '\t'], ['newline', '\n'],
])

function decodeEntities(value: string) {
  return value.replace(/&(#x[\da-f]{1,6}|#\d{1,7}|[a-z]+);/gi, (entity, name: string) => {
    const key = name.toLowerCase()
    if (!key.startsWith('#')) return namedEntities.get(key) ?? entity
    const code = key.startsWith('#x') ? Number.parseInt(key.slice(2), 16) : Number(key.slice(1))
    return code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : '\uFFFD'
  })
}

function safeLink(destination: string) {
  const href = decodeEntities(destination.replace(escapes, '$1'))
  if (!href || /[\s\\\u0000-\u001f\u007f]/u.test(href)) return { external: false }
  const scheme = /^[^/?#:]*:/.exec(href)?.[0].toLowerCase()
  if (scheme && !['https:', 'http:', 'mailto:', 'tel:'].includes(scheme)) return { external: false }
  return { href, external: href.startsWith('//') || scheme === 'http:' || scheme === 'https:' }
}

function linkDestination(source: string, start: number) {
  const label = /\[((?:\\.|[^\[\]\\])*)\]\([ \t]*/y
  label.lastIndex = start
  const match = label.exec(source)
  if (!match) return
  const angled = source[label.lastIndex] === '<'
  const begin = label.lastIndex + Number(angled)
  let end = begin
  let depth = 0
  for (; end < source.length; end++) {
    const char = source[end]
    if (char === '\\' && /[!-/:-@[-`{-~]/.test(source[end + 1] ?? '')) { end++; continue }
    if (angled && char === '<') return
    if (angled ? char === '>' || char === '\n' : /\s/.test(char) || (char === ')' && depth === 0)) break
    if (!angled && char === '(' && ++depth > 32) return
    if (!angled && char === ')') depth--
  }
  if (depth || (angled && source[end] !== '>')) return
  const close = /(?:[ \t]+(?:(['"])(.*?)\1|\(([^()\n]*)\)))?[ \t]*\)/y
  close.lastIndex = end + Number(angled)
  const ending = close.exec(source)
  if (!ending) return
  const title = ending[2] ?? ending[3]
  return { label: match[1], destination: source.slice(begin, end), end: close.lastIndex,
    title: title === undefined ? undefined : decodeEntities(title.replace(escapes, '$1')) }
}

// The stack handles nested emphasis without repeatedly scanning for closers.
function parseInline(source: string, allowLink = true): MarkdownInline[] {
  type Frame = { marker: string; type: MarkdownFormat; children: MarkdownInline[] }
  const root: MarkdownInline[] = []
  const frames: Frame[] = []
  const tokens = /\\(?:[!-/:-@[-`{-~]|\n)|\n|`+|\*+|_+|~{2,}|\[/g
  const ticks = /`+/g
  const punctuation = /[\p{P}\p{S}]/u
  let cursor = 0

  const append = (node: MarkdownInline) => (frames.at(-1)?.children ?? root).push(node)
  const text = (value: string) => { if (value) append(decodeEntities(value)) }

  for (let token = tokens.exec(source); token; token = tokens.exec(source)) {
    const marker = token[0]
    const start = token.index
    const beforeToken = source.slice(cursor, start)
    const hardBreak = marker === '\n' && beforeToken.endsWith('  ')
    text(hardBreak ? beforeToken.trimEnd() : beforeToken)
    cursor = tokens.lastIndex

    if (hardBreak || marker === '\\\n') append({ type: 'break' })
    else if (marker === '\n') append(marker)
    else if (marker[0] === '\\') append(marker[1])
    else if (marker[0] === '`') {
      ticks.lastIndex = cursor
      let close = ticks.exec(source)
      while (close && close[0].length !== marker.length) close = ticks.exec(source)
      if (close) {
        let value = source.slice(cursor, close.index).replace(/\n/g, ' ')
        if (value.startsWith(' ') && value.endsWith(' ') && /[^ ]/.test(value)) value = value.slice(1, -1)
        append({ type: 'code', text: value })
        cursor = tokens.lastIndex = ticks.lastIndex
      } else append(marker)
    } else if (marker === '[') {
      const link = allowLink && source[start - 1] !== '!' ? linkDestination(source, start) : undefined
      if (link) {
        append({ type: 'link', ...safeLink(link.destination), title: link.title, children: parseInline(link.label, false) })
        cursor = tokens.lastIndex = link.end
      } else append(marker)
    } else {
      const before = source[start - 1] ?? ' '
      const after = source[cursor] ?? ' '
      const beforePunctuation = punctuation.test(before)
      const afterPunctuation = punctuation.test(after)
      const left = !/\s/.test(after) && (!afterPunctuation || /\s/.test(before) || beforePunctuation)
      const right = !/\s/.test(before) && (!beforePunctuation || /\s/.test(after) || afterPunctuation)
      const canOpen = left && (marker[0] !== '_' || !right || beforePunctuation)
      const canClose = right && (marker[0] !== '_' || !left || afterPunctuation)
      let rest = marker
      let frame = frames.at(-1)
      while (canClose && frame && rest.startsWith(frame.marker)) {
        frames.pop()
        append({ type: frame.type, children: frame.children })
        rest = rest.slice(frame.marker.length)
        frame = frames.at(-1)
      }
      if (canOpen && rest && rest.length <= 3 && frames.length < 24) {
        if (rest === '~~') frames.push({ marker: rest, type: 'del', children: [] })
        else if (rest.startsWith('~')) append(rest)
        else {
          if (rest.length % 2) frames.push({ marker: rest[0], type: 'em', children: [] })
          if (rest.length >= 2) frames.push({ marker: rest.slice(0, 2), type: 'strong', children: [] })
        }
      } else append(rest)
    }
  }

  text(source.slice(cursor))
  for (const frame of frames) {
    root.push(frame.marker)
    for (const child of frame.children) root.push(child)
  }
  return root
}

const headingPattern = /^ {0,3}(#{1,4})(?:[ \t]+(.*)|$)/
const underlinePattern = /^ {0,3}(=+|-+)[ \t]*$/
const fencePattern = /^( {0,3})(`{3,}(?!`)(?=[^`]*$)|~{3,})[ \t]*(\S*)/
const rulePattern = /^ {0,3}(?:(?:\*[ \t]*){3,}|(?:-[ \t]*){3,}|(?:_[ \t]*){3,})$/
const quotePattern = /^ {0,3}>[ \t]?/
const listPattern = /^( {0,3})([-+*]|\d{1,9}[.)])(?:([ \t]+)(.*)|$)/
const blank = (line: string | undefined) => !line?.trim()

function startsBlock(line: string, interruptParagraph = false) {
  const list = listPattern.exec(line)
  return headingPattern.test(line) || fencePattern.test(line) || rulePattern.test(line) || quotePattern.test(line)
    || Boolean(list && (!interruptParagraph || (list[4] && (!/^\d/.test(list[2]) || Number.parseInt(list[2], 10) === 1))))
}

function tableCells(line: string) {
  const value = line.trim()
  const cells = ['']
  for (let index = Number(value.startsWith('|')); index < value.length; index++) {
    const char = value[index]
    if (char === '\\' && index + 1 < value.length) {
      const next = value[++index]
      cells[cells.length - 1] += next === '|' ? '|' : '\\' + next
    } else if (char !== '|') cells[cells.length - 1] += char
    else if (index < value.length - 1) cells.push('')
  }
  return cells.map(cell => cell.trim())
}

function tableHeader(line: string, next: string | undefined) {
  if (!line.includes('|') || !next) return
  const header = tableCells(line)
  const separators = tableCells(next)
  if (header.length !== separators.length || !separators.every(cell => /^:?-+:?$/.test(cell))) return
  const align = separators.map((cell): MarkdownAlignment => {
    if (cell.endsWith(':')) return cell.startsWith(':') ? 'center' : 'right'
    return cell.startsWith(':') ? 'left' : undefined
  })
  return { header, align }
}

function parseList(lines: string[], index: number, first: RegExpExecArray, depth: number) {
  const marker = first[2].slice(-1)
  const ordered = /^\d/.test(first[2])
  const items: MarkdownListItem[] = []
  let item: RegExpExecArray | null = first
  while (item?.[1] === first[1] && item[2].endsWith(marker) && !rulePattern.test(lines[index])) {
    const padding = item[3]?.length ?? 1
    const offset = item[1].length + item[2].length + (padding > 4 ? 1 : padding)
    const body = (padding > 4 ? item[3].slice(1) : '') + (item[4] ?? '')
    const task = /^\[([ xX])\](?:[ \t]+|$)/.exec(body)
    const itemLines = [task ? body.slice(task[0].length) : body]
    let pendingBlank = false
    while (++index < lines.length) {
      const line = lines[index]
      if (blank(line)) { pendingBlank = true; continue }
      const leading = /^ */.exec(line)![0].length
      if (leading < offset && (pendingBlank || startsBlock(line))) break
      if (pendingBlank) itemLines.push('')
      itemLines.push(leading >= offset ? line.slice(offset) : line)
      pendingBlank = false
    }
    items.push({ checked: task ? task[1] !== ' ' : undefined, blocks: parseBlocks(itemLines, depth + 1) })
    item = listPattern.exec(lines[index] ?? '')
  }
  return { index, block: { type: 'list', ordered, start: ordered ? Number.parseInt(first[2], 10) : undefined, items } satisfies MarkdownBlock }
}

function parseBlocks(lines: string[], depth: number): MarkdownBlock[] {
  if (depth > 24) return [{ type: 'paragraph', children: [lines.join('\n')] }]
  const blocks: MarkdownBlock[] = []
  for (let index = 0; index < lines.length;) {
    const line = lines[index]
    if (blank(line)) { index++; continue }
    const heading = headingPattern.exec(line)
    const fence = fencePattern.exec(line)
    const list = listPattern.exec(line)
    if (heading) {
      const title = (heading[2] ?? '').replace(/(?:^|[ \t]+)#+[ \t]*$/, '').trimEnd()
      blocks.push({ type: 'heading', level: heading[1].length as 1 | 2 | 3 | 4, children: parseInline(title) })
      index++
    } else if (fence) {
      const closer = new RegExp(`^ {0,3}${fence[2][0]}{${fence[2].length},}[ \\t]*$`)
      const indent = new RegExp(`^ {0,${fence[1].length}}`)
      const code: string[] = []
      while (++index < lines.length && !closer.test(lines[index])) code.push(lines[index].replace(indent, ''))
      blocks.push({ type: 'code', text: code.join('\n'), language: fence[3] || undefined })
      index++
    } else if (rulePattern.test(line)) {
      blocks.push({ type: 'rule' })
      index++
    } else if (quotePattern.test(line)) {
      const body: string[] = []
      do { body.push(lines[index++].replace(quotePattern, '')) } while (quotePattern.test(lines[index] ?? ''))
      blocks.push({ type: 'quote', blocks: parseBlocks(body, depth + 1) })
    } else if (list) {
      const parsed = parseList(lines, index, list, depth)
      blocks.push(parsed.block)
      index = parsed.index
    } else {
      const table = tableHeader(line, lines[index + 1])
      if (table) {
        const rows: MarkdownInline[][][] = []
        let paddedCells = 0
        index += 2
        while (!blank(lines[index]) && !startsBlock(lines[index])) {
          const cells = tableCells(lines[index])
          // Limit the number of cells synthesized by short rows in wide tables.
          paddedCells += Math.max(0, table.align.length - cells.length)
          if (paddedCells > 10_000) break
          rows.push(table.align.map((_, column) => parseInline(cells[column] ?? '')))
          index++
        }
        blocks.push({ type: 'table', align: table.align, header: table.header.map(cell => parseInline(cell)), rows })
      } else {
        const body = [line.trimStart()]
        while (++index < lines.length && !blank(lines[index]) && !underlinePattern.test(lines[index]) && !startsBlock(lines[index], true)) {
          if (tableHeader(lines[index], lines[index + 1])) break
          body.push(lines[index].trimStart())
        }
        const children = parseInline(body.join('\n').trimEnd())
        const underline = underlinePattern.exec(lines[index] ?? '')
        if (underline) {
          blocks.push({ type: 'heading', level: underline[1][0] === '=' ? 1 : 2, children })
          index++
        } else blocks.push({ type: 'paragraph', children })
      }
    }
  }
  return blocks
}

/** Studio's string input parses a Markdown subset without treating source text as HTML. */
export function parseMarkdown(content: string): MarkdownBlock[] {
  return parseBlocks(content.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n'), 0)
}
