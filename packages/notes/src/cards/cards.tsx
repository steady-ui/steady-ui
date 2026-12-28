import type { CSSProperties, ReactNode } from 'react'
import './cards.css'

export type NotesCardAction = { onClick?: () => void }
export type ArticleCardProps = NotesCardAction & {
  source: ReactNode; sourceAccent?: string; readingTime?: ReactNode; title: string; excerpt?: ReactNode; badge?: ReactNode; meta?: ReactNode
}
export type VisualNoteCardProps = NotesCardAction & { media: ReactNode; tag?: ReactNode; title: string; subtitle?: ReactNode; date?: ReactNode }
export type VideoCardProps = NotesCardAction & { media: ReactNode; tag?: ReactNode; duration?: ReactNode; title: string; excerpt?: ReactNode; meta?: ReactNode; date?: ReactNode }
export type QuoteCardProps = NotesCardAction & { label?: ReactNode; quote: ReactNode; source: ReactNode; tag?: ReactNode }
export type CollectionCardProps = NotesCardAction & { collage: readonly [ReactNode, ReactNode, ReactNode]; label?: ReactNode; count: number; title: string; meta?: ReactNode }

function Card({ title, type, onClick, children }: NotesCardAction & { title: string; type: string; children: ReactNode }) {
  return <article className="jn-card" data-kind={type}>
    {children}
    {onClick && <button type="button" className="jn-card-action" aria-label={title} onClick={onClick} />}
  </article>
}

function Media({ children, tag, duration }: { children: ReactNode; tag?: ReactNode; duration?: ReactNode }) {
  return <div className="jn-card-media">
    {children}
    {tag != null && <span className="jn-glass-tag">{tag}</span>}
    {duration != null && <span className="jn-duration-tag jn-mono">{duration}</span>}
  </div>
}

function Foot({ children }: { children: ReactNode }) {
  return <div className="jn-card-foot">{children}</div>
}

export function ArticleCard({ source, sourceAccent, readingTime, title, excerpt, badge, meta, onClick }: ArticleCardProps) {
  return <Card title={title} type="article" onClick={onClick}>
    <div className="jn-card-body">
      <div className="jn-card-topmeta">
        <span className="jn-source"><span style={{ '--jn-source-accent': sourceAccent } as CSSProperties} />{source}</span>
        {readingTime != null && <span className="jn-mono">{readingTime}</span>}
      </div>
      <h2>{title}</h2>{excerpt != null && <p>{excerpt}</p>}
      {(meta != null || badge != null) && <Foot>{meta != null && <span>{meta}</span>}{badge != null && <span className="jn-chip">{badge}</span>}</Foot>}
    </div>
  </Card>
}

export function VisualNoteCard({ media, tag, title, subtitle, date, onClick }: VisualNoteCardProps) {
  return <Card title={title} type="visual" onClick={onClick}>
    <Media tag={tag}>{media}</Media>
    <div className="jn-card-body"><h2>{title}</h2>{subtitle != null && <p>{subtitle}</p>}
      {date != null && <Foot><span className="jn-mono">{date}</span></Foot>}
    </div>
  </Card>
}

export function VideoCard({ media, tag, duration, title, excerpt, meta, date, onClick }: VideoCardProps) {
  return <Card title={title} type="video" onClick={onClick}>
    <Media tag={tag} duration={duration}>{media}</Media>
    <div className="jn-card-body"><h2>{title}</h2>{excerpt != null && <p>{excerpt}</p>}
      {(meta != null || date != null) && <Foot>{meta != null && <span>{meta}</span>}{date != null && <span className="jn-mono">{date}</span>}</Foot>}
    </div>
  </Card>
}

export function QuoteCard({ label = '摘录', quote, source, tag, onClick }: QuoteCardProps) {
  return <Card title={typeof quote === 'string' ? quote : typeof source === 'string' ? '摘录 · ' + source : '打开摘录'} type="quote" onClick={onClick}>
    <div className="jn-card-body">
      <span className="jn-quote-label"><span aria-hidden="true">❝</span> {label}</span>
      <blockquote>{quote}</blockquote>
      <Foot><span>{source}</span>{tag != null && <span className="jn-chip">{tag}</span>}</Foot>
    </div>
  </Card>
}

export function CollectionCard({ collage, label = '专题合集', count, title, meta, onClick }: CollectionCardProps) {
  return <Card title={title} type="collection" onClick={onClick}>
    <div className="jn-card-collage">{collage.map((image, index) => <div key={index}>{image}</div>)}</div>
    <div className="jn-card-body">
      <div className="jn-card-topmeta"><span>{label}</span><span className="jn-mono">{count} 篇</span></div>
      <h2>{title}</h2>{meta != null && <Foot><span>{meta}</span></Foot>}
    </div>
  </Card>
}
