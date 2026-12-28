import { useState } from 'react'
import { SteadyIcon } from '../icons'
import { SteadyAvatar, SteadyAvatarGroup } from '../primitives/avatar'
import { SteadyButton } from '../primitives/button'
import { SteadyColorInput } from '../primitives/color-input'
import { SteadyQuarterPickerInput, SteadyWeekPickerInput } from '../primitives/fiscal-picker-input'
import { SteadyIndicator } from '../primitives/indicator'
import { SteadyLightbox } from '../primitives/lightbox'
import { SteadyNavigationProgress, steadyNavigationProgress } from '../primitives/navigation-progress'
import { SteadyToaster, steadyNotify } from '../primitives/toaster'
import { SteadyExampleStage as Stage } from './demo-stage'

const actions = { display: 'flex', flexWrap: 'wrap', gap: 8 } as const

export function ToasterExample() {
  return <Stage id="toaster">
    <div style={actions}>
      <SteadyButton size="compact" onClick={() => steadyNotify.success('报告已归档', { description: '可在研究档案中查看。' })}>成功提示</SteadyButton>
      <SteadyButton size="compact" onClick={() => {
        const id = steadyNotify.error('导出失败', { duration: 0, description: '无法生成 CSV 文件。', action: {
          label: '重试',
          onClick: () => { steadyNotify.dismiss(id); steadyNotify.success('已导出 CSV') },
        } })
      }}>失败提示</SteadyButton>
      <SteadyButton size="compact" onClick={steadyNotify.clear}>清空通知</SteadyButton>
    </div>
    <div style={{ height: 174 }}>
      <SteadyToaster limit={2} position="top-center" embedded />
    </div>
  </Stage>
}

export function AvatarExample() {
  const [all, setAll] = useState(false)
  return <Stage id="avatar">
    <div style={{ ...actions, alignItems: 'center', gap: 14 }}>
      <SteadyAvatarGroup max={all ? undefined : 3}>
        <SteadyAvatar name="Lin Qiao" tone="info" />
        <SteadyAvatar name="陈默" tone="success" />
        <SteadyAvatar name="Rei Ito" tone="warning" />
        <SteadyAvatar name="谢宁" />
        <SteadyAvatar name="Ari Vale" tone="danger" />
      </SteadyAvatarGroup>
      <SteadyButton size="compact" onClick={() => setAll(!all)}>{all ? '收起成员' : '查看全部成员'}</SteadyButton>
    </div>
  </Stage>
}

export function IndicatorExample() {
  const [unread, setUnread] = useState(3)
  return <Stage id="indicator">
    <div style={{ ...actions, alignItems: 'center', gap: 22 }}>
      <SteadyIndicator label={unread} disabled={unread === 0} tone="danger" withBorder>
        <SteadyButton aria-label={`消息，${unread} 条未读`} size="compact" onClick={() => setUnread(unread ? 0 : 3)}>消息</SteadyButton>
      </SteadyIndicator>
      <SteadyIndicator tone="success" position="bottom-end" processing withBorder>
        <SteadyAvatar name="在线 · 陈默" alt="陈默，在线" size="sm" />
      </SteadyIndicator>
    </div>
  </Stage>
}

export function ColorInputExample() {
  const [value, setValue] = useState('#55769A')
  return <Stage id="color-input">
    <SteadyColorInput label="策略标记颜色" value={value} onChange={setValue} description="输入十六进制颜色或点击色块选择。" />
  </Stage>
}

export function QuarterPickerInputExample() {
  return <Stage id="quarter-picker-input">
    <SteadyQuarterPickerInput label="财报季度" defaultValue="2026-Q2" min="2025-Q3" max="2027-Q2" clearable />
  </Stage>
}

export function WeekPickerInputExample() {
  return <Stage id="week-picker-input">
    <SteadyWeekPickerInput label="周报周期" defaultValue="2026-W10" min="2025-W50" max="2026-W53" clearable />
  </Stage>
}

export function NavigationProgressExample() {
  return <Stage id="navigation-progress">
    <div style={{ width: '100%', borderRadius: 8, overflow: 'hidden', border: '1px solid var(--cx-border)', background: 'var(--cx-card-surface)' }}>
      <SteadyNavigationProgress embedded />
      <div style={{ ...actions, padding: 12 }}>
        <SteadyButton size="compact" onClick={steadyNavigationProgress.start}>开始加载</SteadyButton>
        <SteadyButton size="compact" onClick={() => steadyNavigationProgress.increment(25)}>推进 25%</SteadyButton>
        <SteadyButton size="compact" onClick={steadyNavigationProgress.complete}>完成加载</SteadyButton>
      </div>
    </div>
  </Stage>
}

const charts = [
  { caption: '组合净值', color: '#6F90AF', points: '0,164 40,132 80,140 120,119 160,132 200,101 240,90 280,97 320,69 360,74 400,44 440,35' },
  { caption: '样本波动率', color: '#719689', points: '0,119 40,139 80,89 120,132 160,92 200,39 240,78 280,126 320,88 360,114 400,76 440,106' },
  { caption: '最大回撤', color: '#B67E76', points: '0,44 40,64 80,87 120,109 160,82 200,131 240,159 280,136 320,168 360,126 400,98 440,85' },
]
const images = charts.map(({ caption, color, points }) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 260">
    <rect width="520" height="260" fill="#20262e"/>
    <g transform="translate(40 28)">
      <path d="M0 24H440M0 72H440M0 120H440M0 168H440M0 202H440" fill="none" stroke="#39434f"/>
      <polygon points="0,202 ${points} 440,202" fill="${color}" opacity=".18"/>
      <polyline points="${points}" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round"/>
    </g>
  </svg>`
  return { src: 'data:image/svg+xml,' + encodeURIComponent(svg), alt: caption + '趋势图', caption }
})

export function LightboxExample() {
  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState(false)
  return <Stage id="lightbox">
    <div style={actions}>
      {images.map((image, imageIndex) => <SteadyButton key={image.caption} size="compact" onClick={() => {
        setIndex(imageIndex)
        setOpen(true)
      }}><SteadyIcon name="image" size={14} />{image.caption}</SteadyButton>)}
    </div>
    <SteadyLightbox images={images} open={open} index={index} onIndexChange={setIndex} onClose={() => setOpen(false)} />
  </Stage>
}
