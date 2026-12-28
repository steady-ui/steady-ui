import { Meter, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return (
    <Theme theme="light">
      <div style={{ display: 'grid', gap: 12, maxWidth: 420 }}>
        <Meter label="磁盘缓存占用" value={72} max={100} low={60} high={85} optimum={20} description="高于 85% 时触发自动清理。" />
        <Meter
          label="上下文分布"
          max={200}
          sections={[
            { id: 'sys', label: '系统提示', value: 16 },
            { id: 'code', label: '代码片段', value: 68 },
            { id: 'chat', label: '会话历史', value: 36 },
          ]}
          formatValue={(value, max) => `${value}K / ${max}K`}
        />
      </div>
    </Theme>
  )
}
