import { AgentLimitsCard, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const theme = typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  return (
    <Theme theme={theme} style={{ padding: 12, background: 'var(--cx-workspace-surface)' }}>
      <div style={{ maxWidth: 420 }}>
        <AgentLimitsCard
          capacity={200000}
          plan="Studio Pro"
          defaultExpanded
          segments={[
            { id: 'sys', label: '系统提示与规则', tokens: 6400 },
            {
              id: 'tools',
              label: '工具定义',
              tokens: 18200,
              members: [
                { id: 't1', label: '代码检索', tokens: 9600 },
                { id: 't2', label: '浏览器工具', tokens: 8600 },
              ],
            },
            { id: 'history', label: '对话历史', tokens: 54800 },
            { id: 'deferred', label: '按需技能', tokens: 12000, deferred: true },
          ]}
          limits={[
            { id: 'session', label: '5 小时窗口配额', used: 42, resetsAt: '2 小时后重置' },
            { id: 'weekly', label: '本周推理额度', used: 81, resetsAt: '周一 08:00 重置' },
          ]}
        />
      </div>
    </Theme>
  )
}
