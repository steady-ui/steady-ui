import { investmentLabel } from './investment-labels'
import { useEnglish, useSteadyText } from '../tokens/locale'
import { useContext, type ReactNode } from 'react'
import { SteadyResourceCard } from './resource-card'
import { SteadySegmented } from '../primitives/segmented'
import { EmbeddedChart, finite, numberText } from '../charts/finance-chart'
import { SourcePopover } from '../primitives/overlay-primitives'
import { Table, type TableColumn } from '../primitives/table'
import './investment.css'

export function InvestmentDetails({
  label,
  title,
  children,
}: {
  label: string
  title: string
  children: ReactNode
}) {
  const translate = useSteadyText()
  return (
    <SourcePopover label={label} title={title} triggerLabel={title}>
      {(close) => (
        <>
          {children}
          <button type="button" onClick={close}>
            {translate('Close', '关闭')}
          </button>
        </>
      )}
    </SourcePopover>
  )
}

export function InvestmentGroup({ children }: { children: ReactNode }) {
  const embedded = useContext(EmbeddedChart)
  const Frame = embedded ? 'div' : SteadyResourceCard
  return (
    <Frame data-steady-switch-region="" className="cx-invest-stack">
      <EmbeddedChart.Provider value>{children}</EmbeddedChart.Provider>
    </Frame>
  )
}

export function InvestmentCard({
  title,
  className = '',
  actions,
  children,
}: {
  title: string
  className?: string
  actions?: ReactNode
  children: ReactNode
}) {
  const Frame = useContext(EmbeddedChart) ? 'section' : SteadyResourceCard
  return (
    <Frame data-steady-switch-region="" aria-label={title} className={'cx-invest cx-study ' + className}>
      <header className="cx-invest-head">
        <h3>{title}</h3>
        {actions}
      </header>
      <EmbeddedChart.Provider value={true}>{children}</EmbeddedChart.Provider>
    </Frame>
  )
}
export function Switcher<T extends string>({
  label,
  values,
  value,
  onChange,
}: {
  label: string
  values: readonly T[]
  value: T
  onChange: (next: T) => void
}) {
  const isEnglish = useEnglish()
  return (
    <SteadySegmented
      variant="text"
      label={label}
      options={values.map((option) => ({ value: option, label: investmentLabel(option, isEnglish) }))}
      value={value}
      onChange={onChange}
    />
  )
}
export function DataTable({
  label,
  headers,
  rows,
  sort,
}: {
  label: string
  headers: readonly string[]
  rows: readonly { key: string; group?: string; cells: readonly ReactNode[] }[]
  sort?: { column: number; descending: boolean; toggle: () => void }
}) {
  const columns: TableColumn<(typeof rows)[number]>[] = headers.map((header, index) => ({
    key: String(index),
    header,
    align: index === 0 ? 'start' : 'end',
    render: row => row.cells[index],
    sortDirection: sort?.column === index ? (sort.descending ? 'descending' : 'ascending') : undefined,
    onSort: sort?.column === index ? sort.toggle : undefined,
  }))
  return <Table className="cx-invest-scroll" caption={label} data={rows} columns={columns}
    rowKey={row => row.key} groupBy={row => row.group} />
}
export function valueText(n: number | null | undefined, unit = '', digits = 2) {
  return finite(n) ? numberText(n, digits) + unit : '—'
}
export function Change({ n, unit = '%' }: { n: number | null | undefined; unit?: string }) {
  return (
    <span data-move={Math.sign(n ?? 0)}>
      {finite(n) && n > 0 ? '+' : ''}
      {valueText(n, unit)}
    </span>
  )
}
export function periodReturn(start: number | null | undefined, end: number | null | undefined) {
  return finite(start) && start > 0 && finite(end) && end >= 0 ? (end / start - 1) * 100 : null
}
export function isoDay(date: Date) {
  return date.toISOString().slice(0, 10)
}
