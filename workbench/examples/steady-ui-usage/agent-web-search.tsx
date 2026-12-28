import { AgentToolCard, AgentWebSearch, Theme, type AgentWebSearchEntry } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const entries: readonly AgentWebSearchEntry[] = [
  { id: 'q1', type: 'query', label: 'WAI-ARIA treeview keyboard pattern' },
  {
    id: 'p1',
    type: 'sources',
    label: '汇总来源',
    sources: [
      { id: 's1', title: 'Tree View Pattern · W3C APG', url: 'https://www.w3.org/WAI/ARIA/apg/patterns/treeview/', note: '键盘与焦点约定' },
      { id: 's2', title: 'React Aria Tree', url: 'https://react-spectrum.adobe.com/react-aria/Tree.html', note: '树形原语文档' },
    ],
  },
]

export default function Example() {
  return (
    <Theme theme="light">
      <div style={{ display: 'grid', gap: 12, maxWidth: 520 }}>
        <AgentWebSearch entries={entries} defaultOpen />
        <AgentToolCard
          defaultOpen
          tool={{
            type: 'tool',
            name: 'web_search',
            label: '网页搜索',
            status: 'completed',
            args: { query: 'WAI-ARIA treeview' },
            sources: entries[1].sources,
          }}
        />
      </div>
    </Theme>
  )
}
