import { useEffect, useRef, useState } from 'react'
import {
  AgentChat, Badge, Theme, type AgentChatMessage, type AgentComposerAgentPicker,
  type AgentComposerProviderOption, type AgentComposerSpeedControl, type AgentComposerSpeedOption,
  type AgentComposerSubmission,
} from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const providers: readonly AgentComposerProviderOption[] = [
  { id: 'codex', label: 'Codex' },
  { id: 'codefuse', label: 'CodeFuse' },
]
const speeds: readonly AgentComposerSpeedOption[] = [
  { id: 'standard', label: '标准' },
  { id: 'fast', label: '快速', fast: true },
]
const efforts = [{ id: 'xhigh', label: '超高' }, { id: 'ultra', label: '最高' }]
const codexModels = [
  { id: 'gpt-6.2-sol', label: '6.2 Sol', efforts, defaultEffort: 'xhigh' },
  { id: 'gpt-6.1-sol', label: '6.1 Sol', efforts: efforts.slice(0, 1) },
]
const codeFuseModels = [
  { id: 'auto', label: 'Auto（内部模型）' },
  { id: 'glm-5.2', label: 'GLM-5.2' },
]

const history: readonly AgentChatMessage[] = [
  { id: 'question', role: 'user', content: '回测日志里为什么出现两次月末调仓？', editable: true },
  {
    id: 'answer', role: 'assistant', status: 'completed', durationMs: 14000,
    content: '第一行是调仓信号，第二行是下一个交易日的成交回执。它们属于同一轮调仓。',
    blocks: [
      {
        id: 'read', type: 'tool', kind: 'read', name: 'read_file', label: '读取回测日志',
        path: 'reports/alpha.log', status: 'completed',
        result: '2024-10-31 rebalance signal\n2024-11-01 order fill',
      },
    ],
  },
]

export default function Example() {
  const [value, setValue] = useState('')
  const [provider, setProvider] = useState('codex')
  const [codexModel, setCodexModel] = useState(codexModels[0].id)
  const [codeFuseModel, setCodeFuseModel] = useState(codeFuseModels[0].id)
  const [effort, setEffort] = useState('xhigh')
  const [speed, setSpeed] = useState('fast')
  const isCodex = provider === 'codex'
  const agentPicker: AgentComposerAgentPicker = { value: provider, options: providers, onChange: setProvider }
  const speedControl: AgentComposerSpeedControl = { value: speed, options: speeds, onChange: setSpeed }
  const [messages, setMessages] = useState(history)
  const [pendingId, setPendingId] = useState<string>()
  const sequence = useRef(0)
  const running = pendingId !== undefined

  useEffect(() => {
    if (!pendingId) return
    const timer = window.setTimeout(() => {
      setMessages(current => current.map(message => message.id === pendingId
        ? { ...message, status: 'completed', content: '已按信号日期与成交日期核对，结果可在回测日志中复查。' }
        : message))
      setPendingId(undefined)
    }, 1500)
    return () => window.clearTimeout(timer)
  }, [pendingId])

  function submit({ text }: AgentComposerSubmission) {
    const id = String(++sequence.current)
    setMessages(current => [
      ...current,
      { id: `question-${id}`, role: 'user', content: text, editable: true },
      { id, role: 'assistant', content: '', status: 'running' },
    ])
    setValue('')
    setPendingId(id)
  }

  return (
    <Theme windowType="browser" style={{ display: 'flex', height: 'min(75dvh, 620px)', minHeight: 360 }}>
      <AgentChat
        title="Alpha 回测助手"
        surface="canvas"
        headerStyle="minimal"
        headerMenuActions={[{ id: 'example', label: '打开示例记录', disabled: running }]}
        onHeaderMenuAction={() => setMessages(history)}
        emptyLayout="centered-composer"
        emptyContextLine="在 Alpha 工作区开始回测复核"
        suggestions={[{ label: '复核调仓记录', prompt: '为什么月末调仓有两条记录？' }]}
        onCreateSession={() => {
          setMessages([])
          setPendingId(undefined)
          setValue('')
        }}
        statusBadge={<Badge variant="outline">{running ? '运行中' : '就绪'}</Badge>}
        messages={messages}
        value={value}
        onChange={setValue}
        onSubmit={submit}
        running={running}
        onStop={() => {
          setMessages(current => current.map(message => message.id === pendingId
            ? { ...message, status: 'stopped', content: '本轮已停止。' }
            : message))
          setPendingId(undefined)
        }}
        onCopy={message => navigator.clipboard.writeText(message.content)}
        onEdit={(message, content) => setMessages(current => current.map(item =>
          item.id === message.id ? { ...item, content } : item
        ))}
        footerNotice="此示例在本地模拟回复"
        composer={{
          agentPicker,
          model: isCodex ? codexModel : codeFuseModel,
          models: isCodex ? codexModels : codeFuseModels,
          onModelChange: isCodex ? setCodexModel : setCodeFuseModel,
          effort: isCodex ? { value: effort, onChange: setEffort } : undefined,
          speed: isCodex ? speedControl : undefined,
          metaLeft: 'main',
          metaRight: 'Alpha 工作区',
          placeholder: '追问调仓日期或成交记录',
          mentions: [{ id: 'log', label: 'alpha.log', kind: 'file', detail: 'reports/alpha.log' }],
          slashCommands: [{ id: 'summary', name: '总结', insertText: '总结本轮调仓与成交记录。' }],
        }}
      />
    </Theme>
  )
}
