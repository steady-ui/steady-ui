import { useSteadyText } from '../tokens/locale'
import { useMemo, useState, type KeyboardEvent, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Download, Maximize2 } from 'lucide-react'
import { SteadyIconButton } from '../primitives/button'
import { SteadyEmptyState } from '../primitives/feedback'
import { SteadyLightbox } from '../primitives/lightbox'
import './media-gallery.css'

export type SteadyMediaGalleryItem = {
  id: string
  src: string
  title: string
  alt?: string
  detail?: string
  downloadName?: string
  meta?: ReactNode
}

export type SteadyMediaGalleryProps = {
  items: readonly SteadyMediaGalleryItem[]
  activeId?: string
  defaultActiveId?: string
  onSelect?: (id: string) => void
  title?: string
  /** Allow opening the full-screen zoomable Lightbox from the main preview. Defaults to true. */
  enableLightbox?: boolean
  emptyTitle?: string
  emptyDescription?: string
  className?: string
}

export function SteadyMediaGallery(inputProps: SteadyMediaGalleryProps) {
  const translate = useSteadyText()
  const {
  items,
  activeId,
  defaultActiveId,
  onSelect,
  title = translate('Media gallery', '媒体图库'),
  enableLightbox = true,
  emptyTitle = translate('No images', '暂无图片'),
  emptyDescription = translate('No images available to preview.', '当前没有可预览的图片资源。'),
  className = '',
} = inputProps
  const [localId, setLocalId] = useState(defaultActiveId ?? items[0]?.id ?? '')
  const [lightboxOpen, setLightboxOpen] = useState(false)

  const currentIndex = useMemo(() => {
    if (!items.length) return -1
    const targetId = activeId ?? localId
    const found = items.findIndex(item => item.id === targetId)
    return found >= 0 ? found : 0
  }, [activeId, items, localId])

  const current = currentIndex >= 0 ? items[currentIndex] : undefined

  function selectIndex(index: number) {
    if (!items.length) return
    const next = items[(index + items.length) % items.length]
    if (!next) return
    if (activeId === undefined) setLocalId(next.id)
    onSelect?.(next.id)
  }

  function handleThumbKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      selectIndex(currentIndex + 1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      selectIndex(currentIndex - 1)
    } else if (event.key === 'Home') {
      event.preventDefault()
      selectIndex(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      selectIndex(items.length - 1)
    }
  }

  return (
    <section className={['cx-media-gallery', className].filter(Boolean).join(' ')} aria-label={title}>
      <header className="cx-media-gallery-header">
        <h3 className="cx-media-gallery-title">{title}</h3>
        <span className="cx-media-gallery-count">
          {items.length ? `${currentIndex + 1} / ${items.length}` : translate('0 images', '0 张')}
        </span>
      </header>

      {current ? (
        <>
          <figure className="cx-media-gallery-figure">
            <div className="cx-media-gallery-stage">
              {items.length > 1 && (
                <SteadyIconButton
                  label={translate('Previous image', "上一张")}
                  icon={<ChevronLeft size={16} />}
                  onClick={() => selectIndex(currentIndex - 1)}
                  className="cx-media-gallery-nav"
                />
              )}
              {enableLightbox ? (
                <button
                  type="button"
                  className="cx-media-gallery-image-btn"
                  aria-label={translate("Enlarge {title}", "放大查看 {title}", { title: current.title })}
                  onClick={() => setLightboxOpen(true)}
                >
                  <img src={current.src} alt={current.alt ?? current.title} />
                </button>
              ) : (
                <div className="cx-media-gallery-image-wrap">
                  <img src={current.src} alt={current.alt ?? current.title} />
                </div>
              )}
              {items.length > 1 && (
                <SteadyIconButton
                  label={translate('Next image', "下一张")}
                  icon={<ChevronRight size={16} />}
                  onClick={() => selectIndex(currentIndex + 1)}
                  className="cx-media-gallery-nav"
                />
              )}
            </div>

            <figcaption className="cx-media-gallery-caption">
              <div className="cx-media-gallery-caption-text">
                <strong>{current.title}</strong>
                {current.detail && <small>{current.detail}</small>}
              </div>
              <div className="cx-media-gallery-caption-actions">
                {current.meta}
                {enableLightbox && (
                  <SteadyIconButton
                    label={translate('Full screen', "全屏预览")}
                    icon={<Maximize2 size={14} />}
                    onClick={() => setLightboxOpen(true)}
                  />
                )}
                {current.downloadName && (
                  <a
                    href={current.src}
                    download={current.downloadName}
                    aria-label={translate("Download {title}", "下载 {title}", { title: current.title })}
                    className="cx-media-gallery-download"
                  >
                    <Download size={14} aria-hidden="true" />
                  </a>
                )}
              </div>
            </figcaption>
          </figure>

          {items.length > 1 && (
            <ul
              className="cx-media-gallery-thumbs"
              aria-label={translate('Select image', "选择图片")}
              onKeyDown={handleThumbKeyDown}
            >
              {items.map((item, index) => {
                const selected = item.id === current.id
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className="cx-media-gallery-thumb"
                      aria-label={item.title}
                      aria-pressed={selected}
                      data-active={selected || undefined}
                      onClick={() => selectIndex(index)}
                    >
                      <img src={item.src} alt="" loading="lazy" />
                    </button>
                  </li>
                )
              })}
            </ul>
          )}

          {enableLightbox && (
            <SteadyLightbox
              images={items.map(item => ({ src: item.src, alt: item.alt ?? item.title, caption: item.detail ? `${item.title} · ${item.detail}` : item.title }))}
              open={lightboxOpen}
              index={currentIndex}
              onIndexChange={selectIndex}
              onClose={() => setLightboxOpen(false)}
            />
          )}
        </>
      ) : (
        <div className="cx-media-gallery-empty">
          <SteadyEmptyState title={emptyTitle} description={emptyDescription} />
        </div>
      )}
    </section>
  )
}

export {
  SteadyMediaGallery as MediaGallery,
  type SteadyMediaGalleryProps as MediaGalleryProps,
  type SteadyMediaGalleryItem as MediaGalleryItem,
}
