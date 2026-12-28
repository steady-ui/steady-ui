import { ResourceCard, Sparkline, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const visits = [984, 1056, 1034, 1180, 1126, 1208, 1286]

export default function Example() {
  return <Theme windowType="browser">
    <ResourceCard style={{ maxWidth: 360, padding: 16, flexDirection: 'row', alignItems: 'center',
      justifyContent: 'space-between' }}>
      <div>今日访问量<strong style={{ display: 'block', fontSize: 24 }}>{visits.at(-1)!.toLocaleString('zh-CN')}</strong></div>
      <Sparkline data={visits} width={108} height={34} label="近七日访问量，从 984 升至 1,286" />
    </ResourceCard>
  </Theme>
}
