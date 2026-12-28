import { MediaGallery, Theme, type MediaGalleryItem } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const makeSlide = (label: string, color: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270" viewBox="0 0 480 270"><rect width="480" height="270" rx="12" fill="#181a1f"/><path d="M40 200 L160 155 L280 170 L420 90" fill="none" stroke="${color}" stroke-width="4"/><text x="40" y="64" fill="#f3f4f6" font-family="system-ui" font-size="18">${label}</text></svg>`)}`

const items: readonly MediaGalleryItem[] = [
  { id: '1', src: makeSlide('收益曲线快照', '#60a5fa'), title: '收益曲线快照', detail: '深色工作台', downloadName: 'equity.svg' },
  { id: '2', src: makeSlide('因子暴露热图', '#34d399'), title: '因子暴露热图', detail: '行业中性', downloadName: 'factor.svg' },
]

export default function Example() {
  return (
    <Theme theme="light">
      <div style={{ maxWidth: 520 }}>
        <MediaGallery title="研究产物图库" items={items} />
      </div>
    </Theme>
  )
}
