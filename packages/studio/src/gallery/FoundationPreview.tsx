import { Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { steadyColorRamps } from './design-catalog'
import type { SteadyFoundationId } from './design-catalog'
import '../tokens/tokens.css'
import './foundation-previews.css'

const samples = {
  color: <div className="steady-foundation-palette">
    {steadyColorRamps.map(({ id, shades }) => <div key={id}>
      {shades.map(({ token }) => <span key={token} style={{ backgroundColor: `var(${token})` }} />)}
    </div>)}
  </div>,
  typography: <div className="steady-foundation-type">
    <strong>标题 Aa</strong>
    <span>会话正文</span>
    <span>界面辅助文字</span>
    <code>const ready = true</code>
  </div>,
  geometry: <div className="steady-foundation-geometry">
    <div><span className="steady-foundation-control">继续</span><small>通用控件</small></div>
    <div><span className="steady-foundation-icon"><Plus size={22} /></span><small>图标按钮</small></div>
  </div>,
} satisfies Record<SteadyFoundationId, ReactNode>

export function SteadyFoundationPreview({ id }: { id: SteadyFoundationId }) {
  return <div className="cx-theme steady-foundation-preview" aria-hidden="true">{samples[id]}</div>
}
