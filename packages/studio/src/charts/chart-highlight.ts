import { useState, type KeyboardEvent } from 'react'

export function useChartHighlight(selectedIndex?: number | null, onSelectionChange?: (index: number | null) => void) {
  const [hover, setHover] = useState<number>()
  const [focus, setFocus] = useState<number>()
  const [local, setLocal] = useState<number>()
  const locked = selectedIndex === undefined ? local : selectedIndex ?? undefined
  const setLocked = (index: number | undefined) => {
    if (selectedIndex === undefined) setLocal(index)
    if (locked !== index) onSelectionChange?.(index ?? null)
  }
  return {
    active: locked ?? hover ?? focus,
    locked,
    preview: (index: number) => ({
      onPointerEnter: () => setHover(index),
      onPointerLeave: () => setHover(current => current === index ? undefined : current),
      onFocus: () => {
        setHover(undefined)
        setFocus(index)
      },
      onBlur: () => setFocus(current => current === index ? undefined : current),
    }),
    select: (index: number) => {
      if (locked === index) {
        setLocked(undefined)
        setHover(undefined)
        setFocus(undefined)
      } else setLocked(index)
    },
    onEscape: (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || (locked === undefined && hover === undefined && focus === undefined)) return
      event.stopPropagation()
      setLocked(undefined)
      setHover(undefined)
      setFocus(undefined)
    },
  }
}
