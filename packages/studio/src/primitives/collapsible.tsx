import { Activity, useCallback, useLayoutEffect, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import '../tokens/tokens.css'

export type SteadyCollapsibleProps = {
  expanded: boolean
  children?: ReactNode
  header?: ReactNode
  contentKey?: string
  animateContentResize?: boolean
  animateExpansion?: boolean
  contentSpacing?: 'default' | 'compact' | 'none'
  keepMounted?: boolean
  shouldAnimate?: boolean
  contentTransition?: CSSProperties['transition']
  /** Optional source preference adapter; otherwise follow the system setting. */ reducedMotion?: boolean
}
const transition = { duration: 0.3, ease: [0.19, 1, 0.22, 1] as [number, number, number, number] }
/** Q9sx._. Retains its separate keep-mounted/grid and Activity/motion branches. */
export function SteadyCollapsible({
  animateContentResize = true,
  animateExpansion = true,
  children,
  contentKey,
  contentSpacing = 'default',
  expanded,
  header,
  keepMounted,
  shouldAnimate = true,
  contentTransition,
  reducedMotion,
}: SteadyCollapsibleProps) {
  const systemReduced = useReducedMotion(),
    reduced = reducedMotion ?? systemReduced
  const [height, setHeight] = useState<number>(),
    [phase, setPhase] = useState<'unmounted' | 'visible' | 'hidden'>(
      expanded ? 'visible' : 'unmounted',
    )
  const [measured, setMeasured] = useState<HTMLDivElement | null>(null)
  if (expanded && phase !== 'visible') setPhase('visible')
  const animated = shouldAnimate && !reduced,
    visible = expanded || (animated && phase === 'visible')
  const measureRef = useCallback((node: HTMLDivElement | null) => setMeasured(node), [])
  useLayoutEffect(() => {
    if (!measured || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries)
        if (entry.target.getClientRects().length) {
          const box = Array.isArray(entry.borderBoxSize)
            ? entry.borderBoxSize[0]
            : entry.borderBoxSize
          setHeight(box ? box.blockSize : entry.contentRect.height)
        }
    })
    observer.observe(measured)
    return () => observer.disconnect()
  }, [measured])
  const content = (
    <div
      ref={animateContentResize && animated ? measureRef : undefined}
      className={
        contentSpacing === 'default'
          ? 'pt-px pb-2'
          : contentSpacing === 'compact'
            ? 'py-px'
            : undefined
      }
    >
      {children}
    </div>
  )
  if (keepMounted && !animateContentResize)
    return (
      <>
        {header}
        <div
          key={contentKey}
          className="grid"
          inert={!expanded}
          aria-hidden={!expanded}
          style={{
            gridTemplateRows: expanded ? '1fr' : '0fr',
            opacity: +!!expanded,
            transition: animated
              ? contentTransition === undefined
                ? 'grid-template-rows 300ms cubic-bezier(0.19, 1, 0.22, 1), opacity 300ms cubic-bezier(0.19, 1, 0.22, 1)'
                : contentTransition
              : 'none',
          }}
        >
          <div className="min-h-0 overflow-hidden">{content}</div>
        </div>
      </>
    )
  const sizing = animateContentResize
    ? { height: animated ? (height ?? 'auto') : 'auto' }
    : { height: 'auto', gridTemplateRows: '1fr' }
  const closed = animateContentResize ? { height: 0 } : { gridTemplateRows: '0fr' }
  return (
    <>
      {header}
      <div className="contents" inert={!expanded} aria-hidden={!expanded}>
        <motion.div
          key={contentKey}
          className={animateContentResize ? 'overflow-hidden' : 'overflow-hidden grid'}
          initial={false}
          animate={
            expanded
              ? {
                  ...sizing,
                  opacity: 1,
                  overflow: 'hidden',
                  transitionEnd: { overflow: animateContentResize ? 'hidden' : 'visible' },
                }
              : { ...closed, opacity: 0, overflow: 'hidden' }
          }
          transition={
            animateContentResize
              ? animated && (!expanded || animateExpansion)
                ? transition
                : { duration: 0 }
              : {
                  ...(animated && (!expanded || animateExpansion) ? transition : { duration: 0 }),
                  height: { duration: 0 },
                }
          }
          onAnimationComplete={() => {
            if (!expanded && phase === 'visible') setPhase('hidden')
          }}
        >
          {phase !== 'unmounted' && (
            <Activity mode={visible ? 'visible' : 'hidden'}>
              {animateContentResize ? content : <div className="min-h-0 min-w-0">{content}</div>}
            </Activity>
          )}
        </motion.div>
      </div>
    </>
  )
}
