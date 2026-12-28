import { Card, Carousel, CarouselItem, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return (
    <Theme theme="light">
      <div style={{ maxWidth: 520 }}>
        <Carousel label="策略轮播">
          <CarouselItem>
            <Card title="动量轮动" meta="夏普 1.84">按 20 日风险调整动量筛选标的，双周再平衡。</Card>
          </CarouselItem>
          <CarouselItem>
            <Card title="低波红利" meta="回撤 -5.2%">结合股息稳定度与行业中性约束控制波动。</Card>
          </CarouselItem>
          <CarouselItem>
            <Card title="质量成长" meta="年化 +18.6%">跟踪 ROE 与自由现金流覆盖率。</Card>
          </CarouselItem>
        </Carousel>
      </div>
    </Theme>
  )
}
