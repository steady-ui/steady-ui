import { useSteadyText } from '../tokens/locale'
import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { PrimitiveIcon } from '../tokens/primitive-icons'
import './lightbox.css'

export type SteadyLightboxImage = { src: string; alt?: string; caption?: string }
export type SteadyLightboxProps = {
  images: readonly SteadyLightboxImage[]
  open: boolean
  index?: number
  defaultIndex?: number
  onIndexChange?: (index: number) => void
  onClose: () => void
}

const minZoom = 1
const maxZoom = 3
const zoomStep = .5

export function SteadyLightbox({ images, open, index, defaultIndex = 0, onIndexChange, onClose }: SteadyLightboxProps) {
  const translate = useSteadyText()
  const dialog = useRef<HTMLDialogElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const [localIndex, setLocalIndex] = useState(defaultIndex)
  const requested = index ?? localIndex
  const current = Math.max(0, Math.min(images.length - 1, Number.isFinite(requested) ? Math.trunc(requested) : 0))
  const image = images[current]
  const showing = open && Boolean(image)
  const [scale, setScale] = useState(minZoom)
  const previousScale = useRef(minZoom)
  const [lastImage, setLastImage] = useState({ index: current, src: image?.src, open: showing })
  if (lastImage.index !== current || lastImage.src !== image?.src || lastImage.open !== showing) {
    setLastImage({ index: current, src: image?.src, open: showing })
    setScale(minZoom)
  }

  useLayoutEffect(() => {
    const element = dialog.current
    if (!element) return
    if (showing && !element.open) {
      element.showModal()
      closeButton.current?.focus({ preventScroll: true })
    }
    return () => {
      if (element.open) element.close()
    }
  }, [showing])

  useLayoutEffect(() => {
    const scroll = viewport.current
    if (scroll && showing) {
      const ratio = scale / previousScale.current
      const center = (offset: number, length: number) => (offset + length / 2) * ratio - length / 2
      scroll.scrollTo(center(scroll.scrollLeft, scroll.clientWidth), center(scroll.scrollTop, scroll.clientHeight))
    }
    previousScale.current = scale
  }, [scale, showing])

  function move(step: number) {
    if (images.length < 2) return
    const next = (current + step + images.length) % images.length
    if (index === undefined) setLocalIndex(next)
    onIndexChange?.(next)
  }

  function onKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      event.stopPropagation()
      move(event.key === 'ArrowLeft' ? -1 : 1)
    }
  }

  return <dialog ref={dialog} className="cx-lightbox" aria-label={translate('Image preview', "图片预览")} onKeyDown={onKeyDown} onCancel={event => {
    event.preventDefault()
    onClose()
  }}>
    {showing && image && <>
      <header className="cx-lightbox-toolbar">
        <div className="cx-lightbox-zoom" role="group" aria-label={translate('Zoom', "缩放")}>
          <button type="button" className="cx-lightbox-icon" aria-label={translate('Zoom out', "缩小")} disabled={scale <= minZoom}
            onClick={() => setScale(zoom => Math.max(minZoom, zoom - zoomStep))}><PrimitiveIcon name="zoomOut" size={16} /></button>
          <button type="button" className="cx-lightbox-reset" aria-label={translate("Reset zoom ({value1}%)", "重置缩放（{value1}%）", { value1: scale * 100 })}
            onClick={() => setScale(minZoom)}>{scale * 100}%</button>
          <button type="button" className="cx-lightbox-icon" aria-label={translate('Zoom in', "放大")} disabled={scale >= maxZoom}
            onClick={() => setScale(zoom => Math.min(maxZoom, zoom + zoomStep))}><PrimitiveIcon name="zoomIn" size={16} /></button>
        </div>
        <button ref={closeButton} type="button" className="cx-lightbox-icon" aria-label={translate('Close preview', "关闭图片预览")} onClick={onClose}>
          <PrimitiveIcon name="closeBold" size={15} />
        </button>
      </header>
      <div ref={viewport} className="cx-lightbox-viewport" tabIndex={scale > minZoom ? 0 : undefined}
        role="region" aria-label={translate('Preview image', "预览图像")}>
        <img src={image.src} alt={image.alt ?? image.caption ?? ''} draggable={false}
          style={{ width: `${scale * 100}%`, height: `${scale * 100}%` }} />
      </div>
      <footer className="cx-lightbox-footer">
        <button type="button" className="cx-lightbox-icon" aria-label={translate('Previous image', "上一张")} disabled={images.length < 2}
          onClick={() => move(-1)}><PrimitiveIcon name="chevronLeft" size={18} /></button>
        <div className="cx-lightbox-caption" aria-live="polite" aria-atomic="true">
          {image.caption && <span className="cx-lightbox-caption-text">{image.caption}</span>}
          <span className="cx-lightbox-counter">{current + 1} / {images.length}</span>
        </div>
        <button type="button" className="cx-lightbox-icon" aria-label={translate('Next image', "下一张")} disabled={images.length < 2}
          onClick={() => move(1)}><PrimitiveIcon name="chevronRight" size={18} /></button>
      </footer>
    </>}
  </dialog>
}
