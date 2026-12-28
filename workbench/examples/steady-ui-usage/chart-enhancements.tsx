import { DonutChart, FunnelChart, RadialBarChart, SemiCircleProgress, SeriesChart, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const trend = [
  { day: '周一', core: 6, other: 3, net: 4 },
  { day: '周二', core: 7, other: 4, net: 6 },
  { day: '周三', core: -3, other: null, net: 1 },
  { day: '周四', core: -4, other: -2, net: -1 },
  { day: '周五', core: -2, other: -3, net: -2 },
]
const counts = [{ label: '访问', value: 80 }, { label: '注册', value: 40 }, { label: '完成', value: 10 }]

export default function Example() {
  return <Theme windowType="browser" theme={matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'}
    style={{ display: 'grid', gap: 16, maxWidth: 960, marginInline: 'auto', padding: 12, background: 'var(--cx-workspace-surface)' }}>
    <SeriesChart title="分渠道净增" data={trend} xKey="day" stacked curve="smooth" showDots height={200}
      series={[
        { key: 'core', label: '主渠道', mark: 'area' },
        { key: 'other', label: '其他渠道', mark: 'area' },
        { key: 'net', label: '净新增', curve: 'step' },
      ]} />
    <RadialBarChart title="目标达成" variant="semi" roundCaps centerLabel="本月"
      data={[{ label: '复核', value: 12, target: 16, unit: '项' }, { label: '完成', value: 6, max: 12, target: 8, unit: '项' }]} />
    <DonutChart label="来源占比" data={counts} variant="semi" chartLabel="130 人" padAngle={4} roundCaps formatValue={value => `${value} 人`} />
    <SemiCircleProgress aria-label="存储占用" sections={[{ value: 40 }, { value: 20 }]} roundCaps label="60%" />
    <FunnelChart data={counts} label="注册转化" orientation="horizontal" conversionMode="both" />
  </Theme>
}
