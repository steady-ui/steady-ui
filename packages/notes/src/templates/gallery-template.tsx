import { useRef, useState, type ReactNode } from 'react'
import { useBrowserLayoutEffect } from '../tokens/use-browser-layout-effect.js'
import { ArticleCard, CollectionCard, QuoteCard, VideoCard, VisualNoteCard } from '../cards/cards.js'
import { MasonryGrid, type NotesLayout } from '../cards/masonry-grid.js'
import { GalleryShell, MediaFilterBar } from '../shell/gallery-shell.js'
import { Theme, type NotesThemeProps } from '../tokens/theme.js'
import { ReaderTemplate, type NotesAnnotation, type NotesMediaImage, type NotesReaderDocument, type ReaderTemplateProps } from './reader-template.js'
import { sampleCollection } from './sample-data.js'
import './templates.css'

export type NotesMediaKind = 'article' | 'visual' | 'video' | 'quote' | 'collection'
type CollectionBase = { id: string; title: string; source?: string; date?: string; description?: string; tag?: string; document?: NotesReaderDocument }
export type NotesCollectionItem = CollectionBase & (
  | { kind: 'article'; readingTime?: string; sourceAccent?: string }
  | { kind: 'visual'; image: NotesMediaImage }
  | { kind: 'video'; image: NotesMediaImage; duration?: string }
  | { kind: 'quote'; quote: string }
  | { kind: 'collection'; collage: readonly [NotesMediaImage, NotesMediaImage, NotesMediaImage]; count: number; itemIds?: readonly string[] }
)

export type GalleryTemplateProps = Pick<NotesThemeProps, 'theme' | 'preset'> & {
  items?: readonly NotesCollectionItem[]
  brand?: ReactNode
  action?: ReactNode
  readerAction?: ReactNode
  columns?: 2 | 3 | 4
  onOpenItem?: (item: NotesCollectionItem) => void
  onAsk?: ReaderTemplateProps['onAsk']
  onAddNote?: (item: NotesCollectionItem, note: NotesAnnotation) => void
  onSaveQuote?: (item: NotesCollectionItem, quote: string) => void
}

const mediaKinds = [
  ['all', '全部'], ['article', '文章'], ['visual', '图文'], ['video', '视频'], ['quote', '摘录'], ['collection', '专题'],
] as const

function thumbnail(image: NotesMediaImage) {
  return <img src={image.src} alt={image.alt} loading="lazy" decoding="async" />
}

function ItemCard({ item, open }: { item: NotesCollectionItem; open: () => void }) {
  const { title, description, source, date, tag } = item
  switch (item.kind) {
    case 'article': return <ArticleCard title={title} source={source ?? '文章'} sourceAccent={item.sourceAccent} readingTime={item.readingTime} excerpt={description}
      badge={tag} meta={date && <span className="jn-mono">{date}</span>} onClick={open} />
    case 'visual': return <VisualNoteCard title={title} media={thumbnail(item.image)} tag={tag} subtitle={description} date={date} onClick={open} />
    case 'video': return <VideoCard title={title} media={thumbnail(item.image)} tag={tag} duration={item.duration} excerpt={description} meta={source} date={date} onClick={open} />
    case 'quote': return <QuoteCard quote={item.quote} source={source ?? title} tag={tag} onClick={open} />
    case 'collection': return <CollectionCard title={title} count={item.count} collage={[thumbnail(item.collage[0]), thumbnail(item.collage[1]), thumbnail(item.collage[2])]}
      meta={description} onClick={open} />
  }
}

function entryDocument(item: NotesCollectionItem): NotesReaderDocument {
  if (item.document) return item.document
  return {
    title: item.title, source: item.source, date: item.date,
    content: item.kind === 'quote' ? '> ' + item.quote.replace(/\n/g, '\n> ') : item.description ?? '',
    image: item.kind === 'visual' || item.kind === 'video' ? item.image : item.kind === 'collection' ? item.collage[0] : undefined,
    readingTime: item.kind === 'article' ? item.readingTime : item.kind === 'video' ? item.duration : undefined,
  }
}

export function GalleryTemplate({ items = sampleCollection, brand, theme, preset, action, readerAction = action, columns,
  onOpenItem, onAsk, onAddNote, onSaveQuote }: GalleryTemplateProps) {
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState('all')
  const [layout, setLayout] = useState<NotesLayout>('masonry')
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest')
  const [collectionId, setCollectionId] = useState<string>()
  const [currentId, setCurrentId] = useState<string>()
  const notes = useRef(new Map<string, NotesAnnotation[]>())
  const previousScroll = useRef(0)
  const previousItem = useRef<string | undefined>(undefined)
  const content = useRef<HTMLDivElement>(null)
  const current = items.find(item => item.id === currentId)
  const openedId = current?.id
  const collection = items.find(item => item.id === collectionId && item.kind === 'collection')

  useBrowserLayoutEffect(() => {
    if (openedId) window.scrollTo({ top: 0, behavior: 'instant' })
    else if (previousItem.current) {
      const cards = content.current?.querySelectorAll<HTMLElement>('[data-jn-item]')
      Array.from(cards ?? []).find(card => card.dataset.jnItem === previousItem.current)
        ?.querySelector('button')?.focus({ preventScroll: true })
      window.scrollTo({ top: previousScroll.current, behavior: 'instant' })
      previousItem.current = undefined
    }
  }, [openedId])

  function open(item: NotesCollectionItem) {
    onOpenItem?.(item)
    if (item.kind === 'collection' && item.itemIds?.length) {
      setCollectionId(item.id)
      setKind('all')
      setQuery('')
      return
    }
    previousItem.current = item.id
    previousScroll.current = window.scrollY
    setCurrentId(item.id)
  }

  if (current) return <ReaderTemplate key={current.id} document={entryDocument(current)} theme={theme} preset={preset}
    onBack={() => setCurrentId(undefined)} backLabel={collection ? '返回专题' : '返回收藏'} action={readerAction} onAsk={onAsk}
    initialNotes={notes.current.get(current.id)}
    onAddNote={note => {
      notes.current.set(current.id, [note, ...(notes.current.get(current.id) ?? [])])
      onAddNote?.(current, note)
    }}
    onSaveQuote={quote => onSaveQuote?.(current, quote)} />

  const entries = collection?.kind === 'collection' && collection.itemIds
    ? items.filter(item => collection.itemIds?.includes(item.id)) : items
  const keyword = query.trim().toLowerCase()
  const matching = entries.filter(item => [item.title, item.source, item.description, item.tag, item.kind === 'quote' ? item.quote : '']
    .some(value => value?.toLowerCase().includes(keyword)))
  const visible = matching.filter(item => kind === 'all' || item.kind === kind).sort((a, b) => {
    if (!a.date || !b.date) return Number(Boolean(b.date)) - Number(Boolean(a.date))
    return (sort === 'newest' ? -1 : 1) * a.date.localeCompare(b.date)
  })

  return <Theme theme={theme} preset={preset} className="jn-page-template">
    <GalleryShell brand={collection?.title ?? brand} count={entries.length} searchValue={query} onSearchChange={setQuery}
      action={collection ? <><button type="button" className="jn-button" onClick={() => {
        setCollectionId(undefined); setKind('all'); setQuery('')
      }}>← 全部收藏</button>{action}</> : action}
      filterBar={<MediaFilterBar activeId={kind} onChange={setKind} layout={layout} onLayoutChange={setLayout}
        items={mediaKinds.map(([id, label]) => ({ id, label, count: id === 'all' ? matching.length : matching.filter(item => item.kind === id).length }))}
        sort={<select className="jn-sort-select" aria-label="排序" value={sort} onChange={event => setSort(event.currentTarget.value as typeof sort)}>
          <option value="newest">最新收藏</option><option value="oldest">最早收藏</option>
        </select>} />}>
      <div ref={content}>
        {visible.length ? <MasonryGrid layout={layout} columns={columns}>
          {visible.map(item => <div key={item.id} data-jn-item={item.id}><ItemCard item={item} open={() => open(item)} /></div>)}
        </MasonryGrid> : <p className="jn-gallery-empty" role="status">没有找到匹配的收藏。</p>}
      </div>
    </GalleryShell>
  </Theme>
}
