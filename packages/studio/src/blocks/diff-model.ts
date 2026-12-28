/// <reference types="node" preserve="true" />
// The public @pierre/diffs declarations use NodeJS.Timeout.
import { parsePatchFiles } from '@pierre/diffs'
import type { FileDiffMetadata } from '@pierre/diffs'

export type ReviewLine = { before?: string; after?: string }
export type ReviewFile = {
  path: string
  /** Compatibility input; converted to complete file contents before diffing. */
  lines?: readonly ReviewLine[]
  before?: string | null; after?: string | null
  patch?: string; previousPath?: string; binary?: boolean; gitlink?: boolean; metadata?: FileDiffMetadata
}
export type ReviewComment = { path: string; line: number; text: string; side?: 'additions' | 'deletions'; endLine?: number }

export function reviewFileContents(file: ReviewFile, side: 'before' | 'after'): string {
  if (file[side] !== undefined) return file[side] ?? ''
  if (file.lines) return file.lines.flatMap(line => line[side] === undefined ? [] : [line[side]]).join('\n')
  const metadata = file.metadata ?? (file.patch ? parsePatchFiles(file.patch).flatMap(patch => patch.files)[0] : undefined)
  return (side === 'before' ? metadata?.deletionLines : metadata?.additionLines)?.join('') ?? ''
}

function quotedGitPath(input: string, offset: number): { path: string; end: number } | undefined {
  if (input[offset] !== '"') return
  const bytes: number[] = [], encoder = new TextEncoder()
  for (let index = offset + 1; index < input.length; index++) {
    const character = input[index]
    if (character === '"') { try { return { path: new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(bytes)), end: index + 1 } } catch { return } }
    if (character !== '\\') { const code = input.codePointAt(index)!; bytes.push(...encoder.encode(String.fromCodePoint(code))); if (code > 0xffff) index++; continue }
    const next = input[++index]
    if (/[0-7]/.test(next ?? '')) { const octal = input.slice(index).match(/^[0-7]{1,3}/)![0]; bytes.push(parseInt(octal, 8)); index += octal.length - 1; continue }
    const escaped = ({ a: '\x07', b: '\b', t: '\t', n: '\n', v: '\v', f: '\f', r: '\r', '"': '"', '\\': '\\' } as Record<string, string>)[next]
    if (escaped === undefined) return
    bytes.push(...encoder.encode(escaped))
  }
}

/** Normalize Git's quoted UTF-8 paths, classify binary and
 * gitlink files by header index, then delegate hunks to the independent engine. */
export function parseSteadyPatch(patch: string, { maxFiles, onError }: { maxFiles?: number; onError?: (error: unknown) => void } = {}): ReviewFile[] {
  const flags: { binary: boolean; gitlink: boolean; oldPath?: string; newPath?: string; rename?: boolean }[] = []
  let index = -1, inHeader = false
  const normalized = patch.replace(/^.*(?:\r?\n|$)/gm, line => {
    if (line.startsWith('diff --git ')) {
      index++; inHeader = true; flags[index] = { binary: false, gitlink: false }
      if (line[11] === '"') {
        const old = quotedGitPath(line, 11), next = old && quotedGitPath(line, old.end + 1)
        if (old?.path.startsWith('a/') && next?.path.startsWith('b/')) { flags[index].oldPath = old.path.slice(2); flags[index].newPath = next.path.slice(2); return `diff --git ${old.path} ${next.path}${line.endsWith('\r\n') ? '\r\n' : line.endsWith('\n') ? '\n' : ''}` }
      }
    }
    if (index >= 0) {
      if (line.startsWith('@@')) inHeader = false
      if (inHeader && /^(GIT binary patch|Binary files .+ and .+ differ)/.test(line)) flags[index].binary = true
      if (/^(?:(?:new file mode|deleted file mode|old mode|new mode) 160000|index [0-9a-f]+\.\.[0-9a-f]+ 160000)\r?\n?$/.test(line)) flags[index].gitlink = true
      if (line.startsWith('rename from ')) flags[index].rename = true
    }
    if (/^(---|\+\+\+) "/.test(line)) { const token = quotedGitPath(line, 4); if (token) return line.slice(0, 4) + token.path + line.slice(token.end) }
    return line
  })
  let parsed: FileDiffMetadata[]
  try { parsed = parsePatchFiles(normalized).flatMap(item => item.files) } catch (error) { onError?.(error); return [] }
  return parsed.slice(0, maxFiles == null || Number.isNaN(maxFiles) ? undefined : Math.max(0, Math.ceil(maxFiles))).map((original, fileIndex) => {
    const flag = flags[fileIndex], renamed = flag?.rename && original.type === 'change'
    const metadata: FileDiffMetadata = flag?.newPath ? { ...original, name: flag.newPath, ...(renamed ? { type: 'rename-changed' as const } : {}), ...(['rename-pure', 'rename-changed'].includes(original.type) || renamed ? { prevName: flag.oldPath } : {}) } : original
    return { path: metadata.name, previousPath: metadata.prevName, metadata, binary: flag?.binary ?? false, gitlink: flag?.gitlink ?? false }
  })
}

export function diffStats(metadata: FileDiffMetadata) {
  return metadata.hunks.reduce((total, hunk) => ({ additions: total.additions + hunk.additionLines, deletions: total.deletions + hunk.deletionLines }), { additions: 0, deletions: 0 })
}
