import './switch-space.css'

const pending = new WeakMap<HTMLElement, () => void>()

// A centered modal moves its header when the active tab shrinks, even with no scroll.
// Elsewhere keep only the space needed to preserve ancestor scroll positions.
export function reserveSwitchSpace(region: HTMLElement | null) {
  if (!region) return
  const doc = region.ownerDocument
  const height = region.getBoundingClientRect().height
  const scrollers: Element[] = []
  const centeredTabs = region.matches('.cx-tabs') && !!region.closest('.cx-modal')
  let minimum = centeredTabs ? height : 0
  for (let parent = region.parentElement; parent; parent = parent.parentElement) {
    if (parent.scrollTop <= 0) continue
    if (parent !== doc.scrollingElement && !['auto', 'scroll', 'overlay'].includes(getComputedStyle(parent).overflowY)) continue
    const remaining = Math.max(0, parent.scrollHeight - parent.clientHeight - parent.scrollTop)
    minimum = Math.max(minimum, height - remaining)
    scrollers.push(parent)
  }

  pending.get(region)?.()
  if (minimum <= 0) return
  if (!region.hasAttribute('data-steady-switch-region')) region.setAttribute('data-steady-switch-pending', '')
  region.style.setProperty('--steady-switch-space', (centeredTabs ? minimum : Math.ceil(minimum)) + 'px')
  const width = region.clientWidth
  const viewportHeight = doc.documentElement.clientHeight
  const listeners = new AbortController()
  const observer = new ResizeObserver(() => {
    if (!region.isConnected || region.clientWidth !== width || doc.documentElement.clientHeight !== viewportHeight) release()
  })
  const release = () => {
    listeners.abort()
    observer.disconnect()
    if (pending.get(region) !== release) return
    region.removeAttribute('data-steady-switch-pending')
    region.style.removeProperty('--steady-switch-space')
    pending.delete(region)
  }
  pending.set(region, release)
  observer.observe(region)
  if (centeredTabs) {
    observer.observe(doc.documentElement)
    return release
  }
  function releaseAtTop() {
    if (scrollers.every(element => element.scrollTop <= 0)) release()
  }
  for (const element of scrollers) {
    const target = element === doc.scrollingElement ? doc : element
    target.addEventListener('scroll', releaseAtTop, { passive: true, signal: listeners.signal })
  }
  return release
}
