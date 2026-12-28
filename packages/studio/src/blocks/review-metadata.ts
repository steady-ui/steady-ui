import { parseDiffFromFile, type FileDiffMetadata } from '@pierre/diffs'
import { parseSteadyPatch, reviewFileContents, type ReviewFile } from './diff-model'

export function reviewFileMetadata(file: ReviewFile): FileDiffMetadata {
  if (file.metadata) return file.metadata
  if (file.patch) {
    const parsed = parseSteadyPatch(file.patch)
    const found = parsed.find(item => item.path === file.path) ?? parsed[0]
    if (found?.metadata) return found.metadata
  }
  return parseDiffFromFile(
    file.before === null ? null : { name: file.previousPath ?? file.path, contents: reviewFileContents(file, 'before') },
    file.after === null ? null : { name: file.path, contents: reviewFileContents(file, 'after') }, { context: 3 })
}
