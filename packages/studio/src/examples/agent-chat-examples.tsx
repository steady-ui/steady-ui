import { useEffect, useRef, useState } from 'react'
import { SteadyAgentChat } from '../blocks/agent-chat/agent-chat'
import type { AgentChatDensity, AgentChatMessage, AgentQueuedPrompt } from '../blocks/agent-chat/types'
import type { ComposerModel } from '../blocks/model-picker'
import { SteadyIcon } from '../icons'
import { SteadyButton } from '../primitives/button'
import { SteadyDisclosure } from '../primitives/disclosure'
import { SteadyBadge } from '../primitives/feedback'
import { SteadySegmented } from '../primitives/segmented'
import { SteadyTheme, type SteadyThemeMode } from '../tokens/theme'

const providers = [
  { id: 'codex', label: 'Codex', icon: <SteadyIcon name="codex" size={16} /> },
  { id: 'codefuse', label: 'CodeFuse', icon: <SteadyIcon name="code" size={16} /> },
]

const codexEfforts = [
  { id: 'low', label: '低' },
  { id: 'medium', label: '中' },
  { id: 'high', label: '高' },
  { id: 'xhigh', label: '超高' },
  { id: 'ultra', label: '最高' },
]

const codexModels: readonly ComposerModel[] = [
  { id: 'gpt-6.2-sol', label: '6.2 Sol' },
  { id: 'gpt-6.2-astra', label: '6.2 Astra' },
  { id: 'gpt-6.1-sol', label: '6.1 Sol' },
  { id: 'gpt-6-astra', label: '6 Astra' },
  { id: 'gpt-5.6-sol', label: '5.6 Sol' },
  { id: 'gpt-5.6-terra', label: '5.6 Terra' },
  { id: 'gpt-5.6-luna', label: '5.6 Luna' },
].map(item => ({
  ...item,
  efforts: item.id.startsWith('gpt-6.2-') ? codexEfforts : codexEfforts.slice(0, 4),
  defaultEffort: 'xhigh',
}))

const codeFuseModels: readonly ComposerModel[] = [
  { id: 'auto', label: 'Auto（内部模型）', detail: '自动选择可用模型' },
  { id: 'glm-5.2', label: 'GLM-5.2' },
]

const speeds = [{ id: 'standard', label: '标准' }, { id: 'fast', label: '快速', fast: true }]

const reviewDiff = [
  'diff --git a/src/strategies/alpha.ts b/src/strategies/alpha.ts',
  '--- a/src/strategies/alpha.ts',
  '+++ b/src/strategies/alpha.ts',
  '@@ -1,3 +1,4 @@',
  ' export function selectWeights(inputs: MarketInputs) {',
  '-  return rawWeights(inputs)',
  '+  const available = inputs.asOf(inputs.rebalanceDate)',
  '+  return normalizeWeights(rawWeights(available))',
  ' }',
].join('\n')

const review: readonly AgentChatMessage[] = [
  {
    id: 'question-1', role: 'user', editable: true,
    content: '看一下昨夜 Alpha 回测里 2024 年四季度的超额，为何比前次多了 1.8 个百分点？',
  },
  {
    id: 'reply-1', role: 'assistant', engineLabel: 'Codex', status: 'completed',
    content: '差异集中在两次月末调仓。两份回测的标的范围一致，我接下来会核对调仓时点与财务数据可用日期。',
  },
  {
    id: 'coverage-question', role: 'user', editable: true,
    content: '先确认两次运行的股票池和交易费用口径都对齐了吗？',
  },
  {
    id: 'coverage-reply', role: 'assistant', engineLabel: 'Codex', status: 'completed',
    content: '已核对两份运行配置。股票池按交易日取快照，均排除停牌标的，使用相同的佣金和滑点。当前可以把复核范围收窄到财务数据截面和权重计算。',
  },
  {
    id: 'question-2', role: 'user', editable: true,
    content: '用上个版本跑一次相同区间。把差异定位到具体代码，同时保留可以复核的结果。',
    resources: [{ id: 'report', label: '回测报告', kind: 'file', detail: 'reports/alpha-q4.md' }],
  },
  {
    id: 'reply-2', role: 'assistant', engineLabel: 'Codex', status: 'completed', durationMs: 14000,
    content: [
      '差异来自数据截面。旧实现按报告期取值，月末调仓可能读到下个月才发布的财务数据。现在改用调仓日当时可获得的数据截面。',
      '修正后，四季度年化超额从 **8.6%** 回落到 **6.9%**。两次月末调仓贡献了其中约 1.5 个百分点，剩余差异来自权重归一化。',
      '已核对 2024-10-31 和 2024-11-29 的目标权重。接下来会补一组延迟一个交易日的稳健性对照。',
    ].join('\n\n'),
    blocks: [
      { id: 'think', type: 'thinking', status: 'completed', text: '先固定交易日历与撮合参数，再对齐两份回测的财务截面。' },
      {
        id: 'baseline', type: 'tool', kind: 'command', name: 'run_backtest', label: '重跑基线',
        command: 'npm run backtest -- --from 2024-10-01 --to 2024-12-31',
        result: 'rebalance dates: 3\nannualized excess: 8.6%\nreport: reports/alpha-q4.md',
        status: 'completed', exitCode: 0, durationMs: 5100,
      },
      {
        id: 'patch', type: 'tool', kind: 'edit', name: 'apply_patch', label: '按调仓日限制数据截面',
        path: 'src/strategies/alpha.ts', diff: reviewDiff, diffStats: { added: 2, deleted: 1 },
        status: 'completed', durationMs: 3600,
      },
      {
        id: 'review', type: 'tool', kind: 'subagent', name: 'review_weights', label: '子 Agent 复核成交时钟',
        status: 'completed', durationMs: 4300,
        subTools: [
          { id: 'clock', kind: 'read', name: 'read_file', label: '核对撮合时钟', preview: 'src/execution/clock.ts', status: 'completed' },
          { id: 'weight', kind: 'command', name: 'compare_weights', label: '对比月末权重', result: '2024-10-31 / 2024-11-29 verified', status: 'completed' },
        ],
      },
    ],
    fileChanges: [{ path: 'src/strategies/alpha.ts', added: 2, deleted: 1, diff: reviewDiff }],
  },
]

const notes: readonly AgentChatMessage[] = [
  { id: 'notes-system', role: 'system', senderName: 'Alpha 晨晚报', content: '盘前核对清单已更新。' },
  { id: 'notes-1', role: 'user', content: '记录明天开盘前要核对的数据。' },
  { id: 'notes-2', role: 'assistant', status: 'completed', content: '开盘前核对复权行情、财务入库日期以及昨日调仓清单。' },
]

const responseChunks = [
  '我会先固定上一轮的标的范围、调仓日历和交易费用。',
  '\n\n接下来对齐每次调仓使用的数据截面，并比较调仓请求与实际成交日。',
  '\n\n完成后会列出受影响的调仓日、个股权重差异和对应的超额贡献。',
  '\n\n已核对两个样本调仓日，具体结果可以在回测报告里按日复查。',
]

type DemoSession = {
  id: string
  title: string
  messages: readonly AgentChatMessage[]
  draft: string
  prompts: readonly AgentQueuedPrompt[]
  nextChunk?: number
}

const initialSessions: readonly DemoSession[] = [
  {
    id: 'alpha', title: '四季度回测复核', messages: review, draft: '',
    prompts: [
      { id: 'delay', text: '补跑延迟一个交易日的稳健性对照', sourceLabel: '后续追问' },
      { id: 'export', text: '导出两次调仓的权重差异', sourceLabel: '后续追问' },
    ],
  },
  { id: 'notes', title: '盘前核对', messages: notes, draft: '', prompts: [] },
]

function stopTurn(session: DemoSession): DemoSession {
  if (session.nextChunk === undefined) return session
  return {
    ...session, nextChunk: undefined,
    messages: session.messages.map((message, index) => index === session.messages.length - 1
      ? { ...message, content: message.content || '本轮已停止。', status: 'stopped' }
      : message),
  }
}

export function AgentChatDemo() {
  const [theme, setTheme] = useState<SteadyThemeMode>('light')
  const [density, setDensity] = useState<AgentChatDensity>('full')
  const [provider, setProvider] = useState('codex')
  const [codexModel, setCodexModel] = useState(codexModels[0].id)
  const [codeFuseModel, setCodeFuseModel] = useState(codeFuseModels[0].id)
  const [effort, setEffort] = useState('xhigh')
  const [speed, setSpeed] = useState('fast')
  const isCodex = provider === 'codex'
  const [sessions, setSessions] = useState(initialSessions)
  const [activeId, setActiveId] = useState(initialSessions[0].id)
  const [notice, setNotice] = useState('')
  const sequence = useRef(0)
  const active = sessions.find(session => session.id === activeId)
  const running = active?.nextChunk !== undefined
  const anyRunning = sessions.some(session => session.nextChunk !== undefined)

  useEffect(() => {
    if (!anyRunning) return
    const timer = window.setInterval(() => {
      setSessions(current => current.map(session => {
        const step = session.nextChunk
        if (step === undefined) return session
        const complete = step === responseChunks.length - 1
        return {
          ...session,
          nextChunk: complete ? undefined : step + 1,
          messages: session.messages.map((message, index) => index === session.messages.length - 1
            ? { ...message, content: message.content + responseChunks[step], status: complete ? 'completed' : 'running' }
            : message),
        }
      }))
    }, 950)
    return () => window.clearInterval(timer)
  }, [anyRunning])

  function updateSession(update: (session: DemoSession) => DemoSession) {
    setSessions(current => current.map(session => session.id === activeId ? update(session) : session))
  }

  function selectSession(id: string) {
    setActiveId(id)
    setNotice('')
  }

  function createSession() {
    const id = `session-${++sequence.current}`
    setSessions(current => [...current, { id, title: '新会话', messages: [], draft: '', prompts: [] }])
    selectSession(id)
  }

  function startTurn(session: DemoSession, id: string, prompt: string): DemoSession {
    return {
      ...session, nextChunk: 0,
      messages: [
        ...stopTurn(session).messages,
        { id: `${id}-user`, role: 'user', content: prompt, editable: true },
        { id: `${id}-assistant`, role: 'assistant', engineLabel: 'Codex', content: '', status: 'running' },
      ],
    }
  }

  function submit(text: string, queue = false) {
    const id = `turn-${++sequence.current}`
    updateSession(session => queue && session.nextChunk !== undefined
      ? { ...session, draft: '', prompts: [...session.prompts, { id, text }] }
      : startTurn({ ...session, draft: '' }, id, text))
  }

  return (
    <SteadyTheme theme={theme} windowType="browser" style={{ width: '100%', background: 'var(--cx-workspace-surface)', padding: 12 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBlockEnd: 12 }}>
        <SteadySegmented label="主题" variant="sliding" value={theme} onChange={setTheme}
          options={[{ value: 'light', label: '浅色' }, { value: 'dark', label: '深色' }]} />
        <SteadySegmented label="对话密度" variant="sliding" value={density} onChange={setDensity}
          options={[{ value: 'full', label: '宽屏' }, { value: 'compact', label: '紧凑' }]} />
        <SteadyButton
          size="toolbar"
          aria-pressed={running}
          disabled={!active}
          onClick={() => running ? updateSession(stopTurn) : submit('补跑一次延迟成交对照。')}
        >
          {running ? '停止模拟' : '模拟流式输出'}
        </SteadyButton>
      </div>
      <div style={{
        display: 'flex', height: 'min(75dvh, 680px)', minHeight: 440, minWidth: 0,
        width: density === 'compact' ? 'min(440px, 100%)' : '100%', marginInline: 'auto',
      }}>
        <SteadyAgentChat
          title="Quant-Evo Alpha"
          icon={<SteadyIcon name="sparkle" size={16} />}
          density={density}
          sessions={sessions.map(session => ({
            id: session.id, title: session.title, running: session.nextChunk !== undefined,
          }))}
          activeSessionId={active?.id}
          onSelectSession={selectSession}
          onCreateSession={createSession}
          onDeleteSession={id => {
            const remaining = sessions.filter(session => session.id !== id)
            setSessions(remaining)
            selectSession(remaining[0]?.id ?? '')
          }}
          statusBadge={<SteadyBadge variant={running ? 'info' : 'outline'}>{running ? '运行中' : '演示'}</SteadyBadge>}
          headerMenuActions={[{
            id: 'resize', label: density === 'compact' ? '展开大窗' : '收起大窗',
            icon: <SteadyIcon name={density === 'compact' ? 'expand' : 'collapse'} size={14} />,
          }]}
          onHeaderMenuAction={() => setDensity(current => current === 'compact' ? 'full' : 'compact')}
          emptyContextLine={<span>在 Alpha 中使用 {isCodex ? 'Codex' : 'CodeFuse'}</span>}
          pinnedBanner={
            <SteadyDisclosure summary="晨晚报 · 回测进度">
              四季度回测已归档。开盘前核对财务入库日期与最新调仓清单。
            </SteadyDisclosure>
          }
          messages={active?.messages ?? []}
          suggestions={[{ label: '检查调仓时钟', prompt: '核对过去两次调仓的目标权重与成交日。' }]}
          messageNavMinEntries={2}
          showFeedback
          collapseActivityOnComplete
          onCopy={async message => {
            await navigator.clipboard.writeText(message.content)
            setNotice('已复制消息')
          }}
          onEdit={(message, nextText) => updateSession(session => ({
            ...session,
            messages: session.messages.map(item => item.id === message.id ? { ...item, content: nextText } : item),
          }))}
          onInspectFile={file => setNotice(file.path)}
          onFeedback={(_message, feedback) => setNotice(feedback ? '已记录反馈' : '')}
          footerNotice={notice ? <span role="status">{notice}</span> : undefined}
          value={active?.draft ?? ''}
          onChange={draft => updateSession(session => ({ ...session, draft }))}
          onSubmit={({ text }) => submit(text, true)}
          onStop={() => updateSession(stopTurn)}
          running={running}
          composer={{
            disabled: !active,
            agentPicker: { value: provider, options: providers, onChange: setProvider },
            model: isCodex ? codexModel : codeFuseModel,
            models: isCodex ? codexModels : codeFuseModels,
            onModelChange: isCodex ? setCodexModel : setCodeFuseModel,
            effort: isCodex ? { value: effort, onChange: setEffort } : undefined,
            speed: isCodex ? { value: speed, options: speeds, onChange: setSpeed } : undefined,
            addMenuGroups: [{ id: 'references', title: '资料', items: [{ id: 'log', label: '引用回测日志', icon: <SteadyIcon name="fileText" size={16} /> }] }],
            onAddMenuAction: () => updateSession(session => ({ ...session, draft: `${session.draft}reports/alpha.log ` })),
            metaLeft: <><SteadyIcon name="gitBranch" size={14} /> main</>,
            metaRight: 'Alpha 工作区',
            placeholder: '追问回测结果，输入 @ 查看资料、/ 查看指令',
            allowQueueWhileRunning: true,
            mentions: [
              { id: 'alpha', label: 'alpha.ts', kind: 'file', detail: 'src/strategies/alpha.ts' },
              { id: 'report', label: 'alpha-q4.md', kind: 'file', detail: 'reports/alpha-q4.md' },
            ],
            slashCommands: [
              { id: 'summary', name: '总结', description: '整理本轮差异', insertText: '总结本轮差异并列出复核步骤。' },
              { id: 'compare', name: '对照', description: '比较两组回测', insertText: '对比两组回测的调仓权重。' },
            ],
            todos: active?.id === 'alpha' ? [
              { id: 'sample', content: '固定样本和回测参数', status: 'completed' },
              { id: 'lag', content: '补跑延迟成交对照', status: 'in_progress' },
              { id: 'check', content: '复核权重差异', status: 'pending' },
            ] : undefined,
            queuedPrompts: active?.prompts,
            canSteerQueued: running,
            canInsertQueued: !running,
            onSendQueued: id => updateSession(session => {
              const prompt = session.prompts.find(item => item.id === id)
              return prompt ? startTurn({
                ...session, prompts: session.prompts.filter(item => item.id !== id),
              }, prompt.id, prompt.text) : session
            }),
            onRemoveQueued: id => updateSession(session => ({
              ...session, prompts: session.prompts.filter(prompt => prompt.id !== id),
            })),
            onEditQueued: (id, text) => updateSession(session => ({
              ...session,
              prompts: session.prompts.map(prompt => prompt.id === id ? { ...prompt, text } : prompt),
            })),
            onReorderQueued: prompts => updateSession(session => ({ ...session, prompts })),
          }}
        />
      </div>
    </SteadyTheme>
  )
}
