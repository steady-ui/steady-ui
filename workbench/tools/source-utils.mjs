import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'

export const workbench = fileURLToPath(new URL('..', import.meta.url))
export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')

export function walk(node, visit) {
  if (!node?.type) return
  visit(node)
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) value.forEach(child => walk(child, visit))
    else if (value?.type) walk(value, visit)
  }
}
