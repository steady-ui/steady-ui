import { useState } from 'react'
import { SteadyExampleStage } from './demo-stage'
import { SteadyButton } from '../primitives/forms'
import { SteadyAgentPreviewLayout, SteadyBrowserPreview } from '../blocks/previews'

// Local synthetic screenshot: no browser, account, or remote resource is opened.
const screenshot = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="720" height="440" viewBox="0 0 720 440"><rect width="720" height="440" fill="#f9f9f9"/><rect width="720" height="44" fill="#ededed"/><circle cx="24" cy="22" r="5" fill="#afafaf"/><rect x="50" y="14" width="460" height="16" rx="8" fill="white"/><text x="48" y="120" font-family="sans-serif" font-size="30" fill="#1a1c1f">Preview workspace</text><rect x="48" y="155" width="624" height="210" rx="12" fill="white"/><text x="72" y="204" font-family="sans-serif" font-size="18" fill="#5d5d5d">Local demo image</text></svg>')

export function BrowserPreviewExample() {
  const [collapsed, setCollapsed] = useState(false)
  return <SteadyExampleStage id="browser-preview">
    <SteadyBrowserPreview src={screenshot} alt="本地工作区示例截图" collapsed={collapsed} />
    <SteadyButton onClick={() => setCollapsed(!collapsed)}>{collapsed ? '展开预览' : '收起预览'}</SteadyButton>
  </SteadyExampleStage>
}

export function AgentPreviewExample() {
  const [open, setOpen] = useState(true)
  return <SteadyExampleStage id="agent-preview">
    <SteadyAgentPreviewLayout open={open} preview={<div className="cx-preview-demo-body">
      <h3>预览智能体</h3><SteadyBrowserPreview src={screenshot} alt="智能体本地预览示例" />
      <p>这里展示调用方提供的内容。</p>
    </div>}>
      <div className="cx-preview-demo-body"><h3>智能体设置</h3>
        <p>容器达到 960 px 时预览并排显示，预览栏宽 410 px。</p>
        <SteadyButton onClick={() => setOpen(!open)}>{open ? '关闭预览' : '打开预览'}</SteadyButton>
      </div>
    </SteadyAgentPreviewLayout>
  </SteadyExampleStage>
}
