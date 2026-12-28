import { useSteadyText } from '../tokens/locale'
import {
  Children,
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
} from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { SteadyIconButton } from './button'
import './carousel.css'

export type SteadyCarouselAlign = 'start' | 'center'

export type SteadyCarouselProps = {
  /** Accessible name for the carousel region. */
  label: string
  children: ReactNode
  showArrows?: boolean
  showDots?: boolean
  align?: SteadyCarouselAlign
  gap?: number
  previousLabel?: string
  nextLabel?: string
  onSlideChange?: (index: number) => void
  className?: string
}

export type SteadyCarouselItemProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode
}

export function SteadyCarouselItem({ children, className = '', ...props }: SteadyCarouselItemProps) {
  const translate = useSteadyText()
  return (
    <div
      role="group"
      aria-roledescription={translate('Slide', "幻灯片")}
      {...props}
      className={['cx-carousel-item', className].filter(Boolean).join(' ')}
    >
      {children}
    </div>
  )
}

export function SteadyCarousel(inputProps: SteadyCarouselProps) {
  const translate = useSteadyText()
  const {
  label,
  children,
  showArrows = true,
  showDots = true,
  align = 'start',
  gap = 12,
  previousLabel = translate('Previous item', '上一项'),
  nextLabel = translate('Next item', '下一项'),
  onSlideChange,
  className = '',
} = inputProps
  const viewportId = useId()
  const viewportRef = useRef<HTMLDivElement>(null)
  const slideItems = Children.toArray(children).filter(child => child !== null && child !== undefined && typeof child !== 'boolean')
  const count = slideItems.length
  const [activeIndex, setActiveIndex] = useState(0)
  const [edges, setEdges] = useState({ previous: false, next: count > 1 })
  const lastReportedRef = useRef(0)

  const measure = useCallback(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    const slides = Array.from(viewport.children).filter((node): node is HTMLElement => node instanceof HTMLElement)
    if (!slides.length) {
      setActiveIndex(0)
      setEdges({ previous: false, next: false })
      return
    }
    const maxScroll = Math.max(0, viewport.scrollWidth - viewport.clientWidth)
    const scrollPos = Math.abs(viewport.scrollLeft)
    const atStart = scrollPos <= 2
    const atEnd = maxScroll <= 2 || scrollPos >= maxScroll - 2

    const vpRect = viewport.getBoundingClientRect()
    const anchor = align === 'center' ? vpRect.left + vpRect.width / 2 : vpRect.left + 8
    let closest = 0
    let bestDistance = Infinity

    if (atStart) {
      closest = 0
    } else if (atEnd) {
      closest = slides.length - 1
    } else {
      slides.forEach((slide, index) => {
        const rect = slide.getBoundingClientRect()
        const point = align === 'center' ? rect.left + rect.width / 2 : rect.left
        const dist = Math.abs(point - anchor)
        if (dist < bestDistance) {
          bestDistance = dist
          closest = index
        }
      })
    }

    setActiveIndex(closest)
    setEdges({ previous: !atStart, next: !atEnd })
    if (lastReportedRef.current !== closest) {
      lastReportedRef.current = closest
      onSlideChange?.(closest)
    }
  }, [align, onSlideChange])

  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(viewport)
    return () => observer.disconnect()
  }, [measure, count])

  function scrollToSlide(index: number) {
    const viewport = viewportRef.current
    if (!viewport || count === 0) return
    const clamped = Math.max(0, Math.min(count - 1, index))
    const target = viewport.children[clamped]
    if (!(target instanceof HTMLElement)) return
    const reduceMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const left = align === 'center'
      ? target.offsetLeft - (viewport.clientWidth - target.clientWidth) / 2
      : target.offsetLeft
    viewport.scrollTo({ left: Math.max(0, left), behavior: reduceMotion ? 'auto' : 'smooth' })
    setActiveIndex(clamped)
    if (lastReportedRef.current !== clamped) {
      lastReportedRef.current = clamped
      onSlideChange?.(clamped)
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      scrollToSlide(activeIndex - 1)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      scrollToSlide(activeIndex + 1)
    } else if (event.key === 'Home') {
      event.preventDefault()
      scrollToSlide(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      scrollToSlide(count - 1)
    }
  }

  return (
    <section
      role="region"
      aria-roledescription={translate('Carousel', "轮播")}
      aria-label={label}
      className={['cx-carousel', className].filter(Boolean).join(' ')}
      data-align={align}
    >
      <div className="cx-carousel-stage">
        {showArrows && count > 1 && (
          <SteadyIconButton
            label={previousLabel}
            icon={<ChevronLeft size={16} />}
            disabled={!edges.previous}
            onClick={() => scrollToSlide(activeIndex - 1)}
            className="cx-carousel-arrow"
          />
        )}
        <div
          id={viewportId}
          ref={viewportRef}
          tabIndex={0}
          aria-label={label}
          className="cx-carousel-viewport"
          style={{ gap }}
          onScroll={measure}
          onKeyDown={handleKeyDown}
        >
          {slideItems.map((child, index) => {
            const slideLabel = translate("Item {index} of {count}", "第 {index} 项，共 {count} 项", { index: index + 1, count })
            if (isValidElement(child)) {
              const element = child as ReactElement<Record<string, unknown>>
              if (element.type === SteadyCarouselItem) {
                return cloneElement(element, {
                  key: element.key ?? index,
                  'aria-label': (element.props['aria-label'] as string | undefined) ?? slideLabel,
                })
              }
            }
            return (
              <SteadyCarouselItem key={index} aria-label={slideLabel}>
                {child}
              </SteadyCarouselItem>
            )
          })}
        </div>
        {showArrows && count > 1 && (
          <SteadyIconButton
            label={nextLabel}
            icon={<ChevronRight size={16} />}
            disabled={!edges.next}
            onClick={() => scrollToSlide(activeIndex + 1)}
            className="cx-carousel-arrow"
          />
        )}
      </div>
      {showDots && count > 1 && (
        <div className="cx-carousel-dots" role="tablist" aria-label={translate('Carousel navigation', "轮播页码")}>
          {slideItems.map((_, index) => {
            const active = index === activeIndex
            return (
              <button
                key={index}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={viewportId}
                aria-label={translate("Go to item {index}", "切换到第 {index} 项", { index: index + 1 })}
                className="cx-carousel-dot"
                data-active={active || undefined}
                onClick={() => scrollToSlide(index)}
              />
            )
          })}
        </div>
      )}
    </section>
  )
}

export {
  SteadyCarousel as Carousel,
  SteadyCarouselItem as CarouselItem,
  type SteadyCarouselProps as CarouselProps,
  type SteadyCarouselItemProps as CarouselItemProps,
  type SteadyCarouselAlign as CarouselAlign,
}
