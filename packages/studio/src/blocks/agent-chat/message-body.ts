import type { AgentActivityBlock, AgentChatMessage } from './types'

const NO_ACTIVITY: readonly AgentActivityBlock[] = []

export function projectMessageBody(message: AgentChatMessage) {
  const blocks = message.blocks ?? NO_ACTIVITY
  if (message.role === 'user') return { body: message.content, activity: blocks }

  let end = blocks.length
  while (end > 0 && blocks[end - 1].type === 'error') end--
  let start = end
  const text: string[] = []
  while (start > 0) {
    const block = blocks[start - 1]
    if (block.type !== 'text') break
    text.push(block.text)
    start--
  }
  const tail = text.reverse().join('\n\n').trim()
  const body = message.content.trim() ? message.content : tail
  // The final text run can also be mirrored in content by the host.
  const activity = tail && (!message.content.trim() || body.trim().endsWith(tail))
    ? [...blocks.slice(0, start), ...blocks.slice(end)]
    : blocks
  return { body, activity }
}

export function getAgentMessageBody(message: AgentChatMessage) {
  return projectMessageBody(message).body
}
