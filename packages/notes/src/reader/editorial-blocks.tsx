import type { ReactNode } from 'react'
import './markdown.css'

export type HighlightTone = 'blue' | 'green' | 'amber'
export type HighlightMarkProps = { tone?: HighlightTone; children: ReactNode }
export type AiBriefPoint = { label?: string; text: string }
export type AiBriefCardProps = { title?: string; subtitle?: string; points: readonly AiBriefPoint[] }
export type TranscriptClipProps = { media: ReactNode; timestamp: string; label?: string; quote: ReactNode }

export function HighlightMark({ tone = 'blue', children }: HighlightMarkProps) {
  return <mark className="jn-highlight" data-tone={tone}>{children}</mark>
}

export function AiBriefCard({ title = 'AI 速览', subtitle = '30 秒', points }: AiBriefCardProps) {
  return <section className="jn-ai-brief" aria-label={title}>
    <div className="jn-ai-brief-head"><strong>{title}</strong>{subtitle && <span className="jn-mono">{subtitle}</span>}</div>
    <ul>{points.map(({ label, text }, index) => <li key={index}>
      {label && <strong>{label} · </strong>}{text}
    </li>)}</ul>
  </section>
}

export function TranscriptClip({ media, timestamp, label, quote }: TranscriptClipProps) {
  return <figure className="jn-clip">
    <div className="jn-clip-media">{media}</div>
    <figcaption>
      <div className="jn-clip-meta"><span className="jn-mono">{timestamp}</span>{label}</div>
      <blockquote>{quote}</blockquote>
    </figcaption>
  </figure>
}
