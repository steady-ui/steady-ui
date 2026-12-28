import { investmentLabel } from './investment-labels'
import { useSteadyText } from '../tokens/locale'
import { useId, useState, useRef, useEffect, useLayoutEffect } from 'react'
import { Change, DataTable, InvestmentCard, Switcher, valueText } from './investment-ui'
import { useResearchCanvasZoom, minCanvasZoom, maxCanvasZoom } from './investment-canvas-zoom'
import { ScrollArea } from '../primitives/scroll-area'
export type SteadyResearchRound = {
  id: string
  parentId?: string
  title: string
  date: string
  hypothesis: string
  conclusion?: string
  stopCondition?: string
  status: '待验证' | '运行中' | '保留' | '停止'
  parameters: readonly { label: string; value: string }[]
  events: readonly { time: string; stage: string; detail: string }[]
  verification: readonly {
    year: number
    returns: number | null
    benchmark: number | null
    rebalances?: readonly {
      day: string
      signalDay?: string
      points: number | null
      stocks: readonly { symbol: string; points: number | null }[]
    }[]
    contributions: readonly { symbol: string; points: number | null }[]
  }[]
}
function layoutRounds(rounds: readonly SteadyResearchRound[]) {
  const children = new Map<string | undefined, SteadyResearchRound[]>(),
    known = new Set(rounds.map((r) => r.id))
  for (const round of rounds) {
    const parent = round.parentId && known.has(round.parentId) ? round.parentId : undefined
    const list = children.get(parent) ?? []
    list.push(round)
    children.set(parent, list)
  }
  const seen = new Set<string>(),
    nodes: { round: SteadyResearchRound; x: number; y: number }[] = []
  let row = 0
  function visit(round: SteadyResearchRound, depth: number): number | undefined {
    if (seen.has(round.id)) return
    seen.add(round.id)
    const ys = (children.get(round.id) ?? []).flatMap((r) => {
      const y = visit(r, depth + 1)
      return y === undefined ? [] : [y]
    })
    const y = ys.length ? (ys[0] + ys.at(-1)!) / 2 : row++ * 72 + 8
    nodes.push({ round, x: depth * 200 + 8, y })
    return y
  }
  for (const root of children.get(undefined) ?? []) visit(root, 0)
  for (const round of rounds) if (!seen.has(round.id)) visit(round, 0)
  return nodes
}
export function SteadyResearchCanvas({
  rounds,
  onSelect,
}: {
  rounds: readonly SteadyResearchRound[]
  onSelect?: (id: string) => void
}) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const [id, setId] = useState(''),
    [zoom, setZoom] = useState(100),
    [tab, setTab] = useState<'运行过程' | '冻结参数' | '年度验证'>('运行过程'),
    [year, setYear] = useState<number>()
  const uid = useId(),
    current = rounds.find((r) => r.id === id) ?? rounds[0],
    index = current ? rounds.indexOf(current) : -1
  const viewport = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [playing, setPlaying] = useState(false)
  useResearchCanvasZoom(viewport, zoom, setZoom, expanded || !current)
  useLayoutEffect(() => {
    const el = dialog.current
    if (expanded && el && !el.open) el.showModal()
    else if (!expanded && el?.open) el.close()
  }, [expanded])
  useLayoutEffect(() => {
    const el = viewport.current
    const node = el?.querySelector<HTMLElement>('[data-node][aria-current=true]')
    if (!el || !node) return
    const a = el.getBoundingClientRect(),
      b = node.getBoundingClientRect()
    if (b.left < a.left || b.right > a.right)
      el.scrollLeft += b.left < a.left ? b.left - a.left - 8 : b.right - a.right + 8
    if (b.top < a.top || b.bottom > a.bottom)
      el.scrollTop += b.top < a.top ? b.top - a.top - 8 : b.bottom - a.bottom + 8
  }, [current?.id, expanded])
  useEffect(() => {
    if (!playing) return
    const next = rounds[index + 1]
    if (!next) {
      setPlaying(false)
      return
    }
    const timer = setTimeout(() => {
      setId(next.id)
      setYear(undefined)
      onSelect?.(next.id)
    }, 1800)
    return () => clearTimeout(timer)
  }, [playing, index, rounds, onSelect])
  const nodes = layoutRounds(rounds),
    width = nodes.reduce((n, p) => Math.max(n, p.x + 178), 1),
    height = nodes.reduce((n, p) => Math.max(n, p.y + 62), 1)
  const positions = new Map(nodes.map((n) => [n.round.id, n]))
  const chosenYear = current?.verification.find((y) => y.year === year) ?? current?.verification[0]
  function select(round: SteadyResearchRound) {
    setPlaying(false)
    setId(round.id)
    setYear(undefined)
    onSelect?.(round.id)
  }
  const canvas = current && (
    <ScrollArea ref={viewport} className="cx-invest-tree" label={translate('Research branches', "研究分支画布")} tabIndex={0} stableGutter={false}>
      <div style={{ width: (width * zoom) / 100, height: (height * zoom) / 100, position: 'relative' }}>
        <div className="cx-inv-canvas" style={{ width, height, transform: 'scale(' + zoom / 100 + ')' }}>
          <svg width={width} height={height} aria-hidden="true">
            {nodes.map((n) => {
              const parent = n.round.parentId ? positions.get(n.round.parentId) : undefined
              if (!parent) return null
              const x = parent.x + 160,
                y = parent.y + 23,
                end = n.y + 23,
                mid = (x + n.x) / 2
              return (
                <path
                  data-active={n.round.id === current?.id || parent.round.id === current?.id}
                  key={n.round.id}
                  d={`M${x},${y} C${mid},${y} ${mid},${end} ${n.x},${end}`}
                />
              )
            })}
          </svg>
          {nodes.map((n) => (
            <button
              key={n.round.id}
              type="button"
              className="cx-inv-node"
              data-node={n.round.id}
              aria-current={n.round.id === current.id}
              aria-controls={uid}
              style={{ left: n.x, top: n.y }}
              onClick={() => select(n.round)}
            >
              <strong>{n.round.title}</strong>
              <small>
                {investmentLabel(n.round.status, isEnglish)} · {n.round.date}
              </small>
            </button>
          ))}
        </div>
      </div>
    </ScrollArea>
  )
  const zoomControls = (
    <div className="cx-invest-tools">
      <button
        disabled={zoom <= minCanvasZoom}
        aria-label={translate('Zoom out', "缩小画布")}
        onClick={() => setZoom((n) => Math.max(minCanvasZoom, (Math.ceil(n / 25) - 1) * 25))}
      >
        −
      </button>
      <button onClick={() => setZoom(100)} aria-label={translate('Reset zoom', "重置画布缩放")}>
        {Math.round(zoom)}%
      </button>
      <button
        disabled={zoom >= maxCanvasZoom}
        aria-label={translate('Zoom in', "放大画布")}
        onClick={() => setZoom((n) => Math.min(maxCanvasZoom, (Math.floor(n / 25) + 1) * 25))}
      >
        ＋
      </button>
    </div>
  )
  return (
    <InvestmentCard
      title={translate('Research rounds and evidence', "研究轮次与证据")}
      actions={
        <div className="cx-invest-tools">
          {!expanded && zoomControls}
          <button onClick={() => setExpanded(true)} disabled={!current}>
            {translate('Expand canvas', '展开画布')}
          </button>
        </div>
      }
    >
      {current ? (
        <>
          {expanded ? (
            <dialog
              className="cx-invest-expanded"
              aria-label={translate('Expand research canvas', "展开研究画布")}
              ref={dialog}
              onClose={() => setExpanded(false)}
            >
              <div className="cx-invest-head">
                <h3>{translate('Research branch', '研究分支')}</h3>
                {zoomControls}
                <button autoFocus onClick={() => setExpanded(false)}>
                  {translate('Close canvas', '关闭画布')}
                </button>
              </div>
              {canvas}
            </dialog>
          ) : (
            canvas
          )}
          <div id={uid} className="cx-invest-stack">
            <div className="cx-invest-head">
              <h4>{current.title}</h4>
              <div>
                <button
                  onClick={() => {
                    if (!playing && index === rounds.length - 1) select(rounds[0])
                    setPlaying(!playing)
                  }}
                  disabled={rounds.length < 2}
                >
                  {playing ? translate('Pause research replay', '暂停研究回放') : translate('Play research replay', '播放研究回放')}
                </button>
                <input
                  type="range"
                  aria-label={translate('Research replay position', "研究回放位置")}
                  min={1}
                  max={rounds.length}
                  value={index + 1}
                  aria-valuetext={current.title}
                  onChange={(e) => select(rounds[e.target.valueAsNumber - 1])}
                />
                <button disabled={index <= 0} onClick={() => select(rounds[index - 1])}>
                  {translate('Previous round', '上一轮')}
                </button>
                <button disabled={index >= rounds.length - 1} onClick={() => select(rounds[index + 1])}>
                  {translate('Next round', '下一轮')}
                </button>
              </div>
            </div>
            <p>{current.hypothesis}</p>
            {current.conclusion && (
              <p>
                <strong>{translate('Conclusion', '结论')}　</strong>
                {current.conclusion}
              </p>
            )}
            {current.stopCondition && <small>{translate('Stop condition ·', '停止条件 ·')} {current.stopCondition}</small>}
            <Switcher
              label={translate('Research evidence', "研究证据")}
              values={['运行过程', '冻结参数', '年度验证']}
              value={tab}
              onChange={setTab}
            />
            {tab === '运行过程' ? (
              <DataTable
                label={translate('Research timeline', "研究运行时间线")}
                headers={[translate('Stage', '阶段'), translate('Time', '时间'), translate('Record', '记录')]}
                rows={current.events.map((e, i) => ({
                  key: String(i),
                  cells: [e.stage, e.time, e.detail],
                }))}
              />
            ) : tab === '冻结参数' ? (
              <DataTable
                label={translate('Experiment settings', "本轮实验参数")}
                headers={[translate('Parameter', '参数'), translate('Frozen value', '冻结值')]}
                rows={current.parameters.map((p) => ({ key: p.label, cells: [p.label, p.value] }))}
              />
            ) : (
              <>
                <DataTable
                  label={translate('Annual validation results', "年度验证结果")}
                  headers={[translate('Year', '年份'), translate('Strategy return', '策略收益'), translate('Benchmark return', '基准收益'), translate('Excess (pp)', '超额（百分点）')]}
                  rows={current.verification.map((y) => ({
                    key: String(y.year),
                    cells: [
                      <button aria-current={chosenYear === y} onClick={() => setYear(y.year)}>
                        {y.year}
                      </button>,
                      <Change n={y.returns} />,
                      <Change n={y.benchmark} />,
                      <Change
                        n={y.returns !== null && y.benchmark !== null ? y.returns - y.benchmark : null}
                        unit=""
                      />,
                    ],
                  }))}
                />
                {chosenYear && <Contributions key={current.id + chosenYear.year} result={chosenYear} />}
              </>
            )}
          </div>
        </>
      ) : (
        <p className="cx-invest-empty">{translate('No research rounds', '暂无研究轮次')}</p>
      )}
    </InvestmentCard>
  )
}

function Contributions({ result }: { result: SteadyResearchRound['verification'][number] }) {
  const translate = useSteadyText()
  const [mode, setMode] = useState<'按个股' | '按调仓'>('按个股')
  const [showAll, setShowAll] = useState(false)
  const [day, setDay] = useState('')
  const periods = result.rebalances ?? []
  const selected = periods.find((p) => p.day === day) ?? periods[0]
  const rows =
    mode === '按个股' ? result.contributions : periods.map((p) => ({ symbol: p.day, points: p.points }))
  return (
    <>
      {!!periods.length && (
        <Switcher
          label={translate('Contribution details', "贡献明细")}
          values={['按个股', '按调仓']}
          value={mode}
          onChange={(m) => {
            setMode(m)
            setShowAll(false)
          }}
        />
      )}
      <DataTable
        label={result.year + (mode === '按个股' ? translate(' contribution by stock', ' 年逐股贡献') : translate(' contribution by rebalance', ' 年调仓贡献'))}
        headers={[mode === '按个股' ? translate('Instrument', '标的') : translate('Rebalance date', '调仓日'), translate('Contribution (pp)', '收益贡献（百分点）')]}
        rows={(showAll ? rows : rows.slice(0, 5)).map((r) => ({
          key: r.symbol,
          cells: [r.symbol, valueText(r.points)],
        }))}
      />
      {rows.length > 5 && (
        <button onClick={() => setShowAll(!showAll)}>
          {showAll ? translate('Collapse', '收起明细') : translate('View all ', '查看全部 ') + rows.length + translate(' items', ' 项')}
        </button>
      )}
      {mode === '按调仓' && selected && (
        <>
          <label>
            {translate('View round', '查看单轮明细')}
            <select value={selected.day} onChange={(e) => setDay(e.target.value)}>
              {periods.map((p) => (
                <option key={p.day}>{p.day}</option>
              ))}
            </select>
          </label>
          {selected.signalDay && <small>{translate('Signal date', '信号日')} {selected.signalDay}</small>}
          <DataTable
            label={translate('Stock contributions for this round', "单轮个股贡献")}
            headers={[translate('Instrument', '标的'), translate('Contribution (pp)', '收益贡献（百分点）')]}
            rows={selected.stocks.map((r) => ({ key: r.symbol, cells: [r.symbol, valueText(r.points)] }))}
          />
        </>
      )}
    </>
  )
}
