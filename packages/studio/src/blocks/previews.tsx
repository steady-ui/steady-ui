import { useSteadyText } from '../tokens/locale'
import { useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { SteadySpinner } from '../primitives/feedback'
import '../tokens/tokens.css'
import './previews.css'
import '../generated/message-preview-styles.generated.css'

/** BrowserUsePreview image surface (Mseq), with BrowserUseCard's collapsed fit. */
type BrowserFrame = { pointer: string; src: string; width: number; height: number }
export function SteadyBrowserPreview({ src, alt, collapsed = false, aspectRatio = '18 / 11', pointer = src ?? '', isError = false, onAspectRatioChange, renderOverlay }: {
  src?: string; alt: string; collapsed?: boolean; aspectRatio?: string; pointer?: string; isError?: boolean
  onAspectRatioChange?: (ratio: number | undefined) => void; renderOverlay?: (frame: BrowserFrame) => ReactNode
}) {
  const translate = useSteadyText()
  const [frames, setFrames] = useState<{ current: BrowserFrame; previous: BrowserFrame | null } | null>(null)
  const [failedPointer, setFailedPointer] = useState<string | null>(null)
  const failed = isError || failedPointer === pointer
  const ratio = frames && frames.current.width > 0 && frames.current.height > 0 ? frames.current.width / frames.current.height : undefined
  return <div className="cx-browser-preview" data-collapsed={collapsed || undefined}
    data-ready={!!frames || undefined}
    ref={ratio !== undefined && onAspectRatioChange ? () => { onAspectRatioChange(ratio); return () => onAspectRatioChange(undefined) } : undefined}
    style={{ aspectRatio: collapsed ? '3 / 2' : ratio ?? aspectRatio } as CSSProperties}>
    {!frames ? <div className="cx-browser-status" role="status">{failed ? translate('Browser screenshot unavailable', '无法加载浏览器截图') : <SteadySpinner size={18} />}</div>
      : [frames.previous, frames.current].map(frame => frame && <img key={frame.pointer} className="cx-browser-frame"
        data-first-frame={!frames.previous || undefined} data-crossfade={frame === frames.current && !!frames.previous || undefined}
        src={frame.src} alt={frame === frames.current ? alt : ''} decoding="async" draggable={false} />)}
    {frames && renderOverlay?.(frames.current)}
    {src && frames?.current.pointer !== pointer && <img key={pointer} className="cx-browser-decode" alt="" aria-hidden
      data-hidden={!!frames || failed || undefined} decoding="async" src={src} onError={() => setFailedPointer(pointer)}
      onLoad={event => {
        const image = event.currentTarget
        image.decode().then(() => {
          if (!image.isConnected) return
          setFailedPointer(null)
          setFrames(previous => previous?.current.pointer === pointer ? previous : {
            current: { pointer, src, width: image.naturalWidth, height: image.naturalHeight }, previous: previous?.current ?? null,
          })
        }, () => { if (image.isConnected) setFailedPointer(pointer) })
      }} />}
  </div>
}

/** Agent builder profileLayout / profilePreview. The caller owns content and state. */
export function SteadyAgentPreviewLayout({ children, preview, open = true, automatic = false }: {
  children: ReactNode; preview: ReactNode; open?: boolean; automatic?: boolean
}) {
  const translate = useSteadyText()
  return <div className="cx-agent-builder">
    <div className="cx-agent-layout" data-preview-mode={!open ? 'closed' : automatic ? 'automatic' : 'open'}>
      <div className="cx-agent-settings">{children}</div>
      <aside className="cx-agent-preview" tabIndex={-1} aria-label={translate('Preview', "预览")} data-open={open || undefined} inert={!open} aria-hidden={!open}>
        <div className="cx-agent-preview-clip"><div className="cx-agent-preview-content">{preview}</div></div>
      </aside>
    </div>
  </div>
}
