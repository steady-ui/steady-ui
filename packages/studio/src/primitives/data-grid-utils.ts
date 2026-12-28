export type GridCell = { rowId: string; columnKey: string }

export type GridEdit<T extends object> = {
  rowId: string
  key: Extract<keyof T, string>
  before: T[Extract<keyof T, string>]
  after: T[Extract<keyof T, string>]
}

export type GridColumnParseConfig = {
  type?: 'text' | 'number' | 'select'
  options?: readonly string[]
  min?: number
  max?: number
}

export function columnLetter(index: number): string {
  let result = ''
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    result = String.fromCharCode(65 + ((n - 1) % 26)) + result
  }
  return result
}

export function parseGridValue(value: string, column: GridColumnParseConfig, messages?: {
  invalidNumber: string; numberMin: string; numberMax: string; invalidOption: string
}): string | number {
  if (column.type === 'number') {
    const trimmed = value.trim()
    const num = Number(trimmed)
    if (!trimmed || !Number.isFinite(num)) {
      throw new Error(messages?.invalidNumber ?? '请输入有效数字')
    }
    if (column.min !== undefined && num < column.min) {
      throw new Error((messages?.numberMin ?? '不能小于 {value}').replace('{value}', String(column.min)))
    }
    if (column.max !== undefined && num > column.max) {
      throw new Error((messages?.numberMax ?? '不能大于 {value}').replace('{value}', String(column.max)))
    }
    return num
  }
  if (column.type === 'select' && !column.options?.includes(value)) {
    throw new Error(messages?.invalidOption ?? '请从可用选项中选择')
  }
  return value
}

export function applyGridEdits<T extends object>(
  data: readonly T[],
  getRowId: (row: T) => string,
  edits: readonly GridEdit<T>[],
  undo = false,
): T[] {
  const byRow = new Map<string, GridEdit<T>[]>()
  for (const edit of edits) {
    const list = byRow.get(edit.rowId) ?? []
    list.push(edit)
    byRow.set(edit.rowId, list)
  }
  return data.map(row => {
    const changes = byRow.get(getRowId(row))
    if (!changes) return row
    const next = { ...row }
    for (const change of changes) {
      next[change.key] = undo ? change.before : change.after
    }
    return next
  })
}

/** Round-trips quotes, tabs, and newlines copied from spreadsheets. */
export function parseGridClipboard(text: string): string[][] {
  const rows: string[][] = [[]]
  let field = ''
  let quoted = false
  const source = text.replace(/\r\n?/g, '\n')
  for (let i = 0; i < source.length; i++) {
    const char = source[i]
    if (char === '"' && (quoted || field === '')) {
      if (quoted && source[i + 1] === '"') {
        field += '"'
        i++
      } else {
        quoted = !quoted
      }
    } else if (!quoted && (char === '\t' || char === '\n')) {
      rows[rows.length - 1].push(field)
      field = ''
      if (char === '\n') rows.push([])
    } else {
      field += char
    }
  }
  rows[rows.length - 1].push(field)
  if (source.endsWith('\n') && rows[rows.length - 1].length === 1 && rows[rows.length - 1][0] === '') {
    rows.pop()
  }
  return rows
}

export function serializeGridRows(rows: readonly (readonly unknown[])[], separator = ','): string {
  return rows
    .map(row =>
      row
        .map(value => {
          let text = String(value ?? '')
          // Guard against spreadsheet formula injection on string cells.
          if (typeof value === 'string' && /^[\s]*[=+@-]/.test(text)) {
            text = `'${text}`
          }
          return text.includes(separator) || /["\r\n]/.test(text)
            ? `"${text.replace(/"/g, '""')}"`
            : text
        })
        .join(separator),
    )
    .join('\r\n')
}

export function computeGridSummary<T extends object>(
  rows: readonly T[],
  key: Extract<keyof T, string>,
  mode: 'sum' | 'average' | 'count',
): number {
  if (mode === 'count') return rows.length
  let sum = 0
  let numericCount = 0
  for (const row of rows) {
    const raw = row[key]
    const num = typeof raw === 'number' ? raw : typeof raw === 'string' && raw.trim() ? Number(raw) : NaN
    if (Number.isFinite(num)) {
      sum += num
      numericCount++
    }
  }
  if (mode === 'average') return numericCount > 0 ? sum / numericCount : 0
  return sum
}
