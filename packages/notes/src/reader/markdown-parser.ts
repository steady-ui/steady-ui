export type MarkdownInline =
  | { type: 'text' | 'code'; value: string }
  | { type: 'break' }
  | { type: 'strong' | 'emphasis' | 'strike' | 'highlight'; children: MarkdownInline[] }
  | { type: 'link'; url: string; title?: string; children: MarkdownInline[] }
  | { type: 'image'; url: string; title?: string; alt: string }

export type MarkdownCallout = 'note' | 'tip' | 'important' | 'warning' | 'caution'
export type MarkdownAlignment = 'left' | 'center' | 'right' | undefined
export type MarkdownHeading = { id: string; level: 1 | 2 | 3 | 4; text: string }
export type MarkdownListItem = { checked?: boolean; blocks: MarkdownBlock[] }
export type MarkdownBlock =
  | ({ type: 'heading'; children: MarkdownInline[] } & MarkdownHeading)
  | { type: 'paragraph'; children: MarkdownInline[] }
  | { type: 'code'; language: string; value: string }
  | { type: 'rule' }
  | { type: 'quote'; callout?: MarkdownCallout; blocks: MarkdownBlock[] }
  | { type: 'list'; ordered: boolean; start: number; items: MarkdownListItem[]; loose: boolean }
  | { type: 'table'; align: MarkdownAlignment[]; header: MarkdownInline[][]; rows: MarkdownInline[][][] }

export type MarkdownDocument = { blocks: MarkdownBlock[]; toc: MarkdownHeading[] }

const escapes = /\\([!-/:-@[-`{-~])/g
const entities = /&(#x[\da-f]{1,6}|#\d{1,7}|amp|lt|gt|quot|apos|nbsp);/gi
const namedEntities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' }

function decodeEntities(value: string) {
  return value.replace(entities, (entity, name: string) => {
    const key = name.toLowerCase()
    if (!key.startsWith('#')) return namedEntities[key] ?? entity
    const code = key.startsWith('#x') ? Number.parseInt(key.slice(2), 16) : Number(key.slice(1))
    return code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : '\uFFFD'
  })
}

function safeUrl(value: string, image: boolean) {
  const url = decodeEntities(value.replace(escapes, '$1')).trim()
  if (!url || /[\u0000-\u001f\u007f]/u.test(url)) return undefined
  const protocol = /^([^/?#]*?):/.exec(url.replace(/\s/g, ''))?.[1].toLowerCase()
  if (!protocol || ['http', 'https'].includes(protocol) || (!image && ['mailto', 'tel'].includes(protocol))) return url
  if (image && /^data:image\/(?:avif|gif|jpeg|png|webp);base64,[a-z\d+/]+=*$/i.test(url)) return url
  return undefined
}

function plainText(nodes: MarkdownInline[]): string {
  return nodes.map(node => {
    if ('children' in node) return plainText(node.children)
    if (node.type === 'image') return node.alt
    return node.type === 'break' ? ' ' : node.value
  }).join('')
}

function afterBracket(source: string, start: number) {
  let depth = 1
  for (let index = start; index < source.length; index++) {
    if (source[index] === '\\') index++
    else if (source[index] === '[') depth++
    else if (source[index] === ']' && --depth === 0) return index
  }
  return -1
}

function linkDestination(source: string, start: number) {
  let index = start
  while (/\s/.test(source[index] ?? '')) index++
  const angled = source[index] === '<'
  const begin = index + Number(angled)
  if (angled) {
    index = source.indexOf('>', begin)
    if (index < 0 || source.slice(begin, index).includes('\n')) return
  } else {
    let depth = 0
    for (; index < source.length; index++) {
      const character = source[index]
      if (character === '\\' && /[!-/:-@[-`{-~]/.test(source[index + 1] ?? '')) index++
      else if (character === '(') depth++
      else if ((character === ')' && depth-- === 0) || /\s/.test(character)) break
    }
    if (depth > 0) return
  }
  const url = source.slice(begin, index)
  const ending = /^\s*(?:(["'])(.*?)\1\s*|\(([^()\n]*)\)\s*)?\)/.exec(source.slice(index + Number(angled)))
  if (!ending) return
  const title = ending[2] ?? ending[3]
  return { url, title: title === undefined ? undefined : decodeEntities(title.replace(escapes, '$1')), end: index + Number(angled) + ending[0].length }
}

const markers = { '***': 'strong', '___': 'strong', '**': 'strong', '__': 'strong', '*': 'emphasis', '_': 'emphasis', '~~': 'strike', '~': 'strike', '==': 'highlight' } as const

function closingMarker(source: string, marker: keyof typeof markers, start: number) {
  const character = marker[0]
  let nestedSingle = false
  let nestedDouble = false
  for (let index = start; index < source.length; index++) {
    if (source[index] === '\\') { index++; continue }
    if (source[index] === '`') {
      const code = codeSpan(source, index)
      if (code) { index = code.end - 1; continue }
    }
    if (source[index] !== character) continue
    let end = index + 1
    while (source[end] === character) end++
    const length = end - index
    const canClose = index > start && !/\s/.test(source[index - 1])
    const canOpen = end < source.length && !/\s/.test(source[end])
    const emphasis = character === '*' || character === '_'
    if (emphasis && marker.length === 2 && length === 1) {
      if (canClose && nestedSingle) nestedSingle = false
      else if (canOpen) nestedSingle = true
    } else if (emphasis && marker.length === 1 && length === 2) {
      if (canClose && nestedDouble) nestedDouble = false
      else if (canOpen) nestedDouble = true
    } else if (length === marker.length && canClose) {
      if (character !== '_' || !/[\p{L}\p{N}]/u.test(source[end] ?? '')) return index
    } else if (emphasis && length === 3 && canClose) {
      if ((marker.length === 2 && nestedSingle) || (marker.length === 1 && nestedDouble)) return end - marker.length
      if (marker.length < 3) return index
    }
    index = end - 1
  }
  return -1
}

function codeSpan(source: string, start: number) {
  let end = start
  while (source[end] === '`') end++
  const length = end - start
  for (let next = source.indexOf('`', end); next >= 0;) {
    let last = next + 1
    while (source[last] === '`') last++
    if (last - next === length) {
      let value = source.slice(end, next).replace(/\n/g, ' ')
      if (value.startsWith(' ') && value.endsWith(' ') && /\S/.test(value)) value = value.slice(1, -1)
      return { value, end: last }
    }
    next = source.indexOf('`', last)
  }
}

function parseInline(source: string, depth = 0, allowLink = true): MarkdownInline[] {
  if (depth > 32) return [{ type: 'text', value: source }]
  const nodes: MarkdownInline[] = []
  let buffer = ''
  function flush() {
    if (buffer) nodes.push({ type: 'text', value: decodeEntities(buffer) })
    buffer = ''
  }

  for (let index = 0; index < source.length;) {
    const character = source[index]
    const next = source[index + 1]
    if (character === '\n' || (character === '\\' && next === '\n')) {
      const hard = character === '\\' || buffer.endsWith('  ')
      buffer = buffer.trimEnd()
      if (hard) { flush(); nodes.push({ type: 'break' }) }
      else buffer += '\n'
      index += character === '\\' ? 2 : 1
      continue
    }
    if (character === '\\' && /[!-/:-@[-`{-~]/.test(next ?? '')) {
      // Keep an escaped ampersand literal during entity decoding.
      buffer += next === '&' ? '&amp;' : next
      index += 2
      continue
    }
    if (character === '`') {
      const code = codeSpan(source, index)
      if (code) { flush(); nodes.push({ type: 'code', value: code.value }); index = code.end; continue }
      do { buffer += source[index++] } while (source[index] === '`')
      continue
    }
    const image = character === '!' && next === '['
    if (image || (allowLink && character === '[')) {
      const begin = index + (image ? 2 : 1)
      const end = afterBracket(source, begin)
      const destination = end >= 0 && source[end + 1] === '(' ? linkDestination(source, end + 2) : undefined
      if (destination) {
        const children = parseInline(source.slice(begin, end), depth + 1, false)
        const url = safeUrl(destination.url, image)
        flush()
        if (url && image) nodes.push({ type: 'image', url, title: destination.title, alt: plainText(children) })
        else if (url) nodes.push({ type: 'link', url, title: destination.title, children })
        else nodes.push(...children)
        index = destination.end
        continue
      }
    }
    if (allowLink && character === '<') {
      const angle = /^<((?:https?:\/\/|mailto:)[^\s<>]+|[\w.+-]+@[\w.-]+\.[a-z]{2,})>/i.exec(source.slice(index))
      if (angle) {
        const label = angle[1]
        const url = safeUrl(/^[a-z]+:/i.test(label) ? label : 'mailto:' + label, false)
        if (url) {
          flush()
          nodes.push({ type: 'link', url, children: [{ type: 'text', value: label }] })
          index += angle[0].length
          continue
        }
      }
    }
    if ('*_~='.includes(character)) {
      let end = index + 1
      while (source[end] === character) end++
      const candidate = source.slice(index, end)
      const marker = Object.hasOwn(markers, candidate) ? candidate as keyof typeof markers : undefined
      const intraword = character === '_' && /[\p{L}\p{N}]/u.test(source[index - 1] ?? '')
      if (marker && !intraword && end < source.length && !/\s/.test(source[end])) {
        const close = closingMarker(source, marker, end)
        if (close >= 0) {
          flush()
          const children = parseInline(source.slice(end, close), depth + 1, allowLink)
          nodes.push({ type: markers[marker], children: marker.length === 3 ? [{ type: 'emphasis', children }] : children })
          index = close + marker.length
          continue
        }
      }
      buffer += candidate
      index = end
      continue
    }
    buffer += character
    index++
  }
  flush()
  return nodes
}

const fencePattern = /^ {0,3}(`{3,}|~{3,})[ \t]*(.*?)\s*$/
const headingPattern = /^ {0,3}(#{1,4})(?:[ \t]+(.*)|$)/
const rulePattern = /^ {0,3}(?:(?:\*[ \t]*){3,}|(?:-[ \t]*){3,}|(?:_[ \t]*){3,})$/
const quotePattern = /^ {0,3}>[ \t]?/
const listPattern = /^( {0,3})([-+*]|\d{1,9}[.)])(?:([ \t]+)(.*)|$)/
const blank = (line: string | undefined) => !line?.trim()

function tableCells(line: string) {
  const cells = ['']
  const value = line.trim()
  for (let index = Number(value.startsWith('|')); index < value.length; index++) {
    const character = value[index]
    if (character === '\\' && index + 1 < value.length) {
      const next = value[++index]
      cells[cells.length - 1] += next === '|' ? '|' : '\\' + next
    } else if (character === '|') {
      if (index < value.length - 1) cells.push('')
    } else cells[cells.length - 1] += character
  }
  return cells.map(cell => cell.trim())
}

function tableAlignment(line: string | undefined) {
  if (!line) return undefined
  const cells = tableCells(line)
  if (!cells.every(cell => /^:?-+:?$/.test(cell))) return undefined
  return cells.map((cell): MarkdownAlignment => cell.endsWith(':') ? (cell.startsWith(':') ? 'center' : 'right') : cell.startsWith(':') ? 'left' : undefined)
}

function startsBlock(line: string, interruptParagraph = false) {
  const list = listPattern.exec(line)
  return fencePattern.test(line) || headingPattern.test(line) || rulePattern.test(line) || quotePattern.test(line)
    || Boolean(list && (!interruptParagraph || (list[4] && (!/^\d/.test(list[2]) || Number.parseInt(list[2], 10) === 1))))
}

function parseList(lines: string[], start: number, parse: (lines: string[]) => MarkdownBlock[]) {
  const first = listPattern.exec(lines[start])!
  const marker = first[2].slice(-1)
  const ordered = /^\d/.test(first[2])
  const indent = first[1].length
  const items: MarkdownListItem[] = []
  let loose = false
  let index = start
  const sameList = (line: string) => {
    const match = listPattern.exec(line)
    return match && match[1].length === indent && match[2].endsWith(marker) ? match : undefined
  }
  while (index < lines.length && !rulePattern.test(lines[index])) {
    const match = sameList(lines[index])
    if (!match) break
    const padding = match[3]?.length ?? 1
    const offset = indent + match[2].length + (padding > 4 ? 1 : padding)
    let body = (padding > 4 ? ' '.repeat(padding - 1) : '') + (match[4] ?? '')
    const task = /^\[([ xX])\](?:[ \t]+|$)/.exec(body)
    if (task) body = body.slice(task[0].length)
    const itemLines = [body]
    let pendingBlank = false
    index++
    while (index < lines.length) {
      const line = lines[index]
      if (blank(line)) { pendingBlank = true; index++; continue }
      const leading = /^ */.exec(line)![0].length
      if (leading < offset && (pendingBlank || startsBlock(line) || sameList(line))) break
      if (pendingBlank) { itemLines.push(''); loose = true }
      itemLines.push(leading >= offset ? line.slice(offset) : line)
      pendingBlank = false
      index++
    }
    if (pendingBlank && index < lines.length && sameList(lines[index]) && !rulePattern.test(lines[index])) loose = true
    items.push({ checked: task ? task[1] !== ' ' : undefined, blocks: parse(itemLines) })
  }
  return { index, block: { type: 'list', ordered, start: ordered ? Number.parseInt(first[2], 10) : 1, items, loose } satisfies MarkdownBlock }
}

export function parseMarkdown(content: string): MarkdownDocument {
  const toc: MarkdownHeading[] = []
  const used = new Set<string>()
  const nextSuffix = new Map<string, number>()

  function heading(value: string, level: MarkdownHeading['level']): MarkdownBlock {
    const children = parseInline(value)
    const text = plainText(children).trim()
    const base = text.normalize('NFKC').toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, '').replace(/\s+/gu, '-').replace(/^-+|-+$/g, '') || 'section'
    let id = base
    let suffix = nextSuffix.get(base) ?? 2
    while (used.has(id)) id = base + '-' + suffix++
    nextSuffix.set(base, suffix)
    used.add(id)
    toc.push({ id, level, text })
    return { type: 'heading', id, level, text, children }
  }

  function parse(lines: string[], depth = 0): MarkdownBlock[] {
    if (depth > 32) return [{ type: 'paragraph', children: [{ type: 'text', value: lines.join('\n') }] }]
    const blocks: MarkdownBlock[] = []
    for (let index = 0; index < lines.length;) {
      const line = lines[index]
      if (blank(line)) { index++; continue }
      const fence = fencePattern.exec(line)
      const title = headingPattern.exec(line)
      if (fence && (fence[1][0] !== '`' || !fence[2].includes('`'))) {
        const closer = new RegExp('^ {0,3}' + fence[1][0] + '{' + fence[1].length + ',}[ \\t]*$')
        const indent = /^ */.exec(line)![0].length
        const code: string[] = []
        while (++index < lines.length && !closer.test(lines[index])) {
          code.push(lines[index].replace(new RegExp('^ {0,' + indent + '}'), ''))
        }
        blocks.push({ type: 'code', language: fence[2].split(/\s+/)[0], value: code.join('\n') })
        index++
      } else if (title) {
        blocks.push(heading((title[2] ?? '').replace(/(?:^|[ \t]+)#+[ \t]*$/, ''), title[1].length as MarkdownHeading['level']))
        index++
      } else if (rulePattern.test(line)) {
        blocks.push({ type: 'rule' })
        index++
      } else if (quotePattern.test(line)) {
        const body: string[] = []
        do { body.push(lines[index++].replace(quotePattern, '')) } while (index < lines.length && quotePattern.test(lines[index]))
        const callout = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*$/i.exec(body[0])?.[1].toLowerCase() as MarkdownCallout | undefined
        blocks.push({ type: 'quote', callout, blocks: parse(callout ? body.slice(1) : body, depth + 1) })
      } else if (listPattern.test(line)) {
        const list = parseList(lines, index, item => parse(item, depth + 1))
        blocks.push(list.block)
        index = list.index
      } else if (/^(?: {4}|\t)/.test(line)) {
        const code: string[] = []
        while (index < lines.length && (/^(?: {4}|\t)/.test(lines[index]) || blank(lines[index]))) {
          code.push(lines[index++].replace(/^(?: {4}|\t)/, ''))
        }
        while (code.length && blank(code.at(-1))) code.pop()
        blocks.push({ type: 'code', language: '', value: code.join('\n') })
      } else {
        const align = line.includes('|') ? tableAlignment(lines[index + 1]) : undefined
        const cells = align ? tableCells(line) : []
        if (align && cells.length === align.length) {
          index += 2
          const rows: MarkdownInline[][][] = []
          while (index < lines.length && lines[index].includes('|') && !startsBlock(lines[index])) {
            const row = tableCells(lines[index++])
            rows.push(align.map((_, column) => parseInline(row[column] ?? '')))
          }
          blocks.push({ type: 'table', align, header: cells.map(cell => parseInline(cell)), rows })
        } else {
          const body = [line.trimStart()]
          index++
          while (index < lines.length && !blank(lines[index]) && !/^ {0,3}(?:=+|-+)[ \t]*$/.test(lines[index]) && !startsBlock(lines[index], true)) {
            if (lines[index].includes('|') && tableAlignment(lines[index + 1])) break
            body.push(lines[index++].trimStart())
          }
          const underline = /^ {0,3}(=+|-+)[ \t]*$/.exec(lines[index] ?? '')
          if (underline) {
            blocks.push(heading(body.join(' ').trim(), underline[1][0] === '=' ? 1 : 2))
            index++
          } else blocks.push({ type: 'paragraph', children: parseInline(body.join('\n').trimEnd()) })
        }
      }
    }
    return blocks
  }

  return { blocks: parse(content.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n')), toc }
}

export function extractMarkdownToc(content: string): MarkdownHeading[] {
  return parseMarkdown(content).toc
}
