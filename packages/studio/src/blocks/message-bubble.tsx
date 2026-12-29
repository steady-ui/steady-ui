import { useSteadyText } from '../tokens/locale'
import type { CSSProperties } from 'react'
import { FileCode } from 'lucide-react'
import { SteadyCopy } from '../primitives/copy'
import './workflow.css'
import '../generated/message-preview-styles.generated.css'

export type SteadyMessage = { id: string; role: 'user' | 'assistant'; text: string; attachments?: readonly string[] }
export function SteadyMessageBubble({ message, as: Root = 'div', alignment = 'end', compact = false, fromOtherUser = false, temporary = false, accentColor }: {
  message: SteadyMessage; as?: 'div' | 'li'; alignment?: 'start' | 'end'; compact?: boolean; fromOtherUser?: boolean; temporary?: boolean; accentColor?: string
}) {
  const translate = useSteadyText()
  const user = message.role === 'user'
  const bubbleClass = ['cx-user-bubble', alignment === 'start' && 'cx-user-bubble-start', compact && 'cx-user-bubble-compact',
    fromOtherUser && 'cx-user-bubble-other', temporary && 'cx-user-bubble-temporary', accentColor != null && 'cx-user-bubble-accent'].filter(Boolean).join(' ')
  return <Root className="cx-message" data-role={message.role}>
    <span className="cx-visually-hidden">{message.role === 'user' ? translate('User', '用户') : translate('Assistant', '助手')}</span>
    <div className={user ? bubbleClass : undefined} data-user-message-bubble={user || undefined}
      data-compact={user && compact || undefined} data-empty={user && !message.text || undefined}
      style={user ? { '--user-message-accent-color': accentColor } as CSSProperties : undefined}>
      {user && temporary && <svg aria-hidden="true" focusable="false" className="cx-user-bubble-outline"><rect x="0.5" y="0.5" width="calc(100% - 1px)" height="calc(100% - 1px)" fill="none" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1" strokeDasharray="8 8" vectorEffect="non-scaling-stroke" /></svg>}
      <p>{message.text}</p>{!!message.attachments?.length && <div className="cx-message-attachments">{message.attachments.map((file, i) => <span key={i}><FileCode aria-hidden />{file}</span>)}</div>}</div>
    {message.role === 'assistant' && <SteadyCopy key={message.text} text={message.text} />}
  </Root>
}
