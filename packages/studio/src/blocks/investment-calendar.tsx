import { numberFormat } from '../tokens/number-formats'
import { useSteadyConfig } from '../tokens/provider'
import { investmentLabel } from './investment-labels'
import { useSteadyText } from '../tokens/locale'
import { useMemo, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { SteadySegmented } from '../primitives/segmented'
import { CalendarGrid, type CalendarTile } from '../primitives/calendar-grid'
import { CalendarHeatmap } from '../charts/calendar-heatmap'
import { InvestmentCard } from './investment-ui'
import { type SteadyAccountSeries } from './investment-account'
import {
  calendarEntries,
  calendarPeriods,
  calendarScales,
  shiftMonth,
  summarize,
  type CalendarEntry,
  type CalendarScale,
} from './investment-calendar-model'
import './investment-calendar.css'

type CalendarProps = {
  account: SteadyAccountSeries
  day?: string
  onDayChange?: (day: string) => void
  /** Masks monetary readings in the calendar, including accessible names and tooltips. */
  hideAmounts?: boolean
}

export function SteadyPortfolioCalendar({ account, day, onDayChange, hideAmounts = false }: CalendarProps) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const { locale } = useSteadyConfig()
  const fullNumber = numberFormat(locale, 'currencyAmount')
  const entries = useMemo(() => calendarEntries(account.snapshots, isEnglish), [account.snapshots, isEnglish])
  const byDate = useMemo(() => new Map(entries.map((e) => [e.day, e])), [entries])
  const [localDay, setLocalDay] = useState(''),
    [scale, setScale] = useState<CalendarScale>('日'),
    [unit, setUnit] = useState<'amount' | 'percent'>('amount')
  const [browse, setBrowse] = useState<{ anchor: string; month: string }>(),
    [focus, setFocus] = useState<{ view: string; start: string }>()
  const selectedDay = day ?? (byDate.has(localDay) ? localDay : entries.at(-1)?.day)
  const selected = selectedDay ? byDate.get(selectedDay) : undefined
  const selectDay = (next: string) => {
    setLocalDay(next)
    setBrowse(undefined)
    setFocus(undefined)
    onDayChange?.(next)
  }
  if (!entries.length || !selectedDay || !/^\d{4}-(0[1-9]|1[0-2])-\d{2}$/.test(selectedDay))
    return (
      <InvestmentCard title={translate('Returns calendar', "收益日历")}>
        <p className="cx-invest-empty">{translate('No portfolio snapshots', '暂无持仓快照')}</p>
      </InvestmentCard>
    )
  const firstMonth = entries[0].day.slice(0, 7),
    lastMonth = entries[entries.length - 1].day.slice(0, 7)
  const anchor = account.id + '/' + selectedDay
  const month =
    browse?.anchor === anchor && browse.month >= firstMonth && browse.month <= lastMonth
      ? browse.month
      : selectedDay.slice(0, 7)
  const year = month.slice(0, 4),
    monthly = scale === '日' || scale === '周'
  const prefix = monthly ? month : scale === '月' ? year : ''
  const visible = entries.filter((e) => e.day.startsWith(prefix)),
    summary = summarize(visible)
  const periods = scale === '日' ? [] : calendarPeriods(entries, scale, month, isEnglish)
  const view = anchor + '/' + scale + '/' + prefix
  const period = periods.find((p) =>
    focus?.view === view ? p.start === focus.start : selectedDay >= p.start && selectedDay <= p.end,
  )
  const amount = unit === 'amount',
    currency = account.currency === 'CNY' ? translate(' CNY', '元') : account.currency
  const symbol =
    ({ CNY: '¥', JPY: '¥', USD: '$', HKD: 'HK$', EUR: '€' } as Record<string, string>)[account.currency] ??
    account.currency
  const unitOptions = [
    { value: 'amount' as const, label: symbol, ariaLabel: translate('Amount', '金额') },
    { value: 'percent' as const, label: '%', ariaLabel: translate('Return', '收益率') },
  ]
  const format = (v: number | null, compact = false) => {
    if (v === null) return '—'
    if (amount && hideAmounts) return '••••'
    const sign = v > 0 ? '+' : ''
    if (compact && amount && Math.abs(v) >= 1000) {
      const big = Math.abs(v) >= 10000
      return sign + (v / (big ? 10000 : 1000)).toFixed(1) + (big ? translate(' × 10,000', '万') : translate('k', '千'))
    }
    return sign + fullNumber.format(v) + (amount ? '' : '%')
  }
  const withUnit = (v: number | null) => format(v) + (amount && v !== null ? ' ' + currency : '')
  const returnField = (value: number | null) => ({ label: amount ? translate('Profit', '收益额') : translate('Return', '收益率'), value: withUnit(value) })
  const recordText = (e: CalendarEntry) =>
    e.detail + (!amount && e.gain !== null && e.rate === null ? translate(' · Return unavailable', ' · 收益率无法计算') : '')
  const dayValue = (e: CalendarEntry) => (amount ? e.gain : e.rate === null ? null : e.rate * 100)
  const total = amount ? summary.amount : summary.percent
  const periodTiles: CalendarTile[] = periods.map((p) => {
    const value = amount ? p.amount : p.percent
    return {
      key: p.start,
      label: p.name,
      reading: format(value, true),
      value,
      selected: p === period,
      available: !!p.lastDay,
      heading: p.name,
      fields: [
        { label: translate('Period', '区间'), value: p.start + ' → ' + p.end },
        returnField(value),
        ...(p.partial ? [{ label: translate('Record', '记录'), value: translate('Incomplete data', '部分记录待补充') }] : []),
        ...(!amount && p.rateUnavailable ? [{ label: translate('Details', '说明'), value: translate('Return unavailable', '收益率无法计算') }] : []),
      ],
    }
  })
  const navigate = (choice: string) => {
    setBrowse({ anchor, month: choice })
    setFocus(undefined)
  }
  const prevDisabled = monthly ? month <= firstMonth : year <= firstMonth.slice(0, 4)
  const nextDisabled = monthly ? month >= lastMonth : year >= lastMonth.slice(0, 4)
  const clampMonth = (target: string) =>
    target < firstMonth ? firstMonth : target > lastMonth ? lastMonth : target
  const heading = isEnglish ? (monthly ? month : year) : monthly ? year + ' 年 ' + Number(month.slice(5)) + ' 月' : year + ' 年'
  const choices: string[] = []
  if (scale !== '年')
    for (
      let m = monthly ? firstMonth : firstMonth.slice(0, 4) + '-01';
      m <= (monthly ? lastMonth : lastMonth.slice(0, 4) + '-01');
      m = shiftMonth(m, monthly ? 1 : 12)
    )
      choices.push(m)
  const detail =
    scale === '日' && selectedDay.startsWith(month)
      ? { text: selected ? recordText(selected) : selectedDay + translate(' · No record', ' · 未记录'), value: selected ? dayValue(selected) : null }
      : period
        ? {
            text:
              period.start +
              ' → ' +
              period.end +
              (period.partial ? translate(' · Incomplete data', ' · 部分记录待补充') : '') +
              (!amount && period.rateUnavailable ? translate(' · Return unavailable', ' · 收益率无法计算') : ''),
            value: amount ? period.amount : period.percent,
          }
        : null
  return (
    <InvestmentCard title={translate('Returns calendar', "收益日历")} className="cx-portfolio-colors cx-earn-cal">
      <div className="cx-cal-tools">
        <SteadySegmented
          variant="sliding"
          label={translate('Calendar interval', "日历粒度")}
          options={calendarScales.map(value => ({ value, label: investmentLabel(value, isEnglish) }))}
          value={scale}
          onChange={(s) => {
            setScale(s)
            setFocus(undefined)
          }}
        />
        <SteadySegmented
          variant="sliding"
          label={translate('Calendar unit', "日历单位")}
          options={unitOptions}
          value={unit}
          onChange={setUnit}
        />
      </div>
      <div className="cx-cal-nav">
        {scale === '年' ? (
          <strong>{translate('Annual returns', '历年收益')}</strong>
        ) : (
          <>
            <button
              type="button"
              className="cx-cal-arrow"
              aria-label={monthly ? translate('Previous month', '上个月') : translate('Previous year', '上一年')}
              disabled={prevDisabled}
              onClick={() => navigate(clampMonth(shiftMonth(month, monthly ? -1 : -12)))}
            >
              <ChevronLeft size={16} />
            </button>
            <label className="cx-cal-jump">
              <strong aria-live="polite">{heading}</strong>
              <ChevronDown aria-hidden="true" size={12} />
              <select
                aria-label={monthly ? translate('Go to month', '跳转月份') : translate('Go to year', '跳转年份')}
                value={monthly ? month : year + '-01'}
                onChange={(e) => navigate(clampMonth(e.target.value))}
              >
                {!choices.includes(monthly ? month : year + '-01') && <option value={monthly ? month : year + '-01'}>{monthly ? month : year}</option>}
                {choices.map((m) => (
                  <option key={m} value={m}>
                    {monthly ? m : m.slice(0, 4)}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="cx-cal-arrow"
              aria-label={monthly ? translate('Next month', '下个月') : translate('Next year', '下一年')}
              disabled={nextDisabled}
              onClick={() => navigate(clampMonth(shiftMonth(month, monthly ? 1 : 12)))}
            >
              <ChevronRight size={16} />
            </button>
          </>
        )}
      </div>
      <div className="cx-cal-summary">
        <span>{translate('Recorded gains', '已记录收益')}</span>
        <strong data-move={Math.sign(total ?? 0)}>
          {format(total)}
          {amount && total !== null && <small> {currency}</small>}
        </strong>
        <small>
          {summary.count} {isEnglish ? (summary.count === 1 ? 'period' : 'periods') : '个收益区间'}{summary.partial ? translate(' · Incomplete', ' · 部分待补充') : ''}
          {!amount && summary.rateUnavailable ? translate(' · Return unavailable', ' · 收益率无法计算') : ''}
        </small>
      </div>
      {scale === '日' ? (
        <CalendarHeatmap month={month} label={translate('Daily returns', "每日收益")} withMonthLabel={false}
          data={Object.fromEntries(visible.map(entry => {
            const value = dayValue(entry)
            return [entry.day, {
              // Mask magnitudes in the heat scale as well as in visible and accessible readings.
              value: amount && hideAmounts && value !== null ? Math.sign(value) : value,
              fields: [returnField(value), { label: translate('Record', '记录'), value: recordText(entry) }],
            }]
          }))} formatValue={v => format(v, true)} day={selectedDay} onDayChange={selectDay} />
      ) : (
        <CalendarGrid key={scale + '/' + prefix} tiles={periodTiles} daily={false} label={translate('Periodic returns', "分期收益")}
          columns={scale === '周' ? 2 : scale === '月' ? 4 : 3}
          onSelect={id => setFocus({ view, start: id })} />
      )}
      <footer className="cx-cal-caption">
        {detail && (
          <div className="cx-cal-selection">
            <span>{detail.text}</span>
            <strong data-move={Math.sign(detail.value ?? 0)}>{withUnit(detail.value)}</strong>
            {period?.lastDay && (
              <button type="button" className="cx-inv-action" onClick={() => selectDay(period.lastDay!)}>
                {translate('View latest record', '查看末次记录')}
              </button>
            )}
          </div>
        )}
        <p>
          {amount ? translate('Amounts are summed over recorded periods.', '金额按记录区间汇总。') : translate('Returns exclude net deposits and compound over recorded periods.', '收益率扣除净转入，按记录区间连乘。')}{translate(' A dash marks missing records. Returns spanning periods are not split.', '未记录显示 —，跨期收益不拆分。')}{scale === '周' ? translate(' Weeks crossing months show only dates in the current month.', '跨月周按本月日期展示。') : ''}
        </p>
      </footer>
    </InvestmentCard>
  )
}
