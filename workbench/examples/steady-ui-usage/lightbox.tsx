import { useState } from 'react'
import { Button, Lightbox, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const images = [
  { caption: '组合净值', points: '20,115 70,90 120,97 170,65 220,71 270,35 300,27' },
  { caption: '最大回撤', points: '20,30 70,55 120,48 170,96 220,77 270,104 300,93' },
].map(({ caption, points }) => ({
  src: 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 140">
    <rect width="320" height="140" fill="#20262e"/>
    <polyline points="${points}" fill="none" stroke="#8ca8bf" stroke-width="3"/>
  </svg>`),
  alt: caption + '趋势图',
  caption,
}))

export default function Example() {
  const [open, setOpen] = useState(false)
  return <Theme windowType="browser">
    <Button onClick={() => setOpen(true)}>查看研究图表</Button>
    <Lightbox images={images} open={open} onClose={() => setOpen(false)} />
  </Theme>
}
