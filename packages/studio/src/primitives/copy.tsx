import { useSteadyConfig } from '../tokens/provider'
import { useEffect, useRef, useState } from 'react'
import assets from '../generated/copy-assets.generated.json'
import '../generated/content-styles.generated.css'
import './copy.css'

/** uuN8.i. Clipboard access is a host capability; rejected writes keep Copy. */
export function SteadyCopy({ text, iconOnly = false, label, onCopy, className = '', variant = 'default' }: {
  text: string; iconOnly?: boolean; label?: string; onCopy?: () => boolean | void | Promise<boolean | void>; className?: string; variant?: 'default' | 'toolbar'
}) {
  const { messages: t } = useSteadyConfig()
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)
  const pending = useRef(false), mounted = useRef(true), timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; clearTimeout(timer.current) } }, [])
  const asset = copied ? assets.Uhbj : assets.Q30N
  const toolbar = copied ? assets.checkToolbar : assets.copyToolbar
  return <button type="button" className={`cx-copy ${className}`} data-variant={variant} data-copied={copied || undefined}
    aria-label={copied ? t.copied : label ?? t.copy} aria-busy={busy || undefined} aria-disabled={busy || undefined}
    onClick={copied ? undefined : event => {
      event.stopPropagation()
      if (pending.current) return
      const finish = (success: boolean) => {
        if (!mounted.current) return
        pending.current = false; setBusy(false)
        if (!success) return
        setCopied(true); clearTimeout(timer.current)
        timer.current = setTimeout(() => { timer.current = undefined; setCopied(false) }, 2000)
      }
      try {
        const result = onCopy ? onCopy() : navigator.clipboard.writeText(text)
        if (result != null && typeof result !== 'boolean') {
          pending.current = true; setBusy(true)
          result.then(value => finish(value !== false), () => finish(false))
        } else finish(result !== false)
      } catch { finish(false) }
    }}>{variant === 'toolbar' ? <svg aria-hidden="true" focusable="false" width={toolbar.canvas.width} height={toolbar.canvas.height} viewBox={toolbar.canvas.viewBox} className="cx-copy-icon" dangerouslySetInnerHTML={{ __html: toolbar.body }} /> : <svg {...asset.svg} className="cx-copy-icon"><path {...asset.path} /></svg>}{!iconOnly && <span>{copied ? t.copied : label ?? t.copy}</span>}</button>
}
