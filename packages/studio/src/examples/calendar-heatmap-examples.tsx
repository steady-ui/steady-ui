import { useState } from 'react'
import { SteadyExampleStage } from './demo-stage'
import { CalendarHeatmap } from '../charts/calendar-heatmap'
import { dailyActivity, dailyReturns } from './calendar-heatmap-examples-data'

const buildActivity = Object.fromEntries(Array.from({ length: 365 }, (_, index) => {
  const date = new Date(Date.UTC(2026, 0, index + 1))
  const value = index % 19 === 0 ? null : date.getUTCDay() % 6 === 0 ? 0 : (index * 13 % 17) + 1
  return [date.toISOString().slice(0, 10), value]
}))

const reviews = Object.fromEntries(Array.from({ length: 90 }, (_, i) => {
  const date = new Date(Date.UTC(2028, 1, i + 1)).toISOString().slice(0, 10)
  const value = [6, 0, null, 12, 8, 4, 9, 7, 3, 5, 10, 8, 6, 9][i % 14]
  return [date, i % 14 === 3 ? { value, target: 10 } : value]
}))

export function CalendarHeatmapExample() {
  const [day, setDay] = useState('')
  const [reviewDay, setReviewDay] = useState('2028-02-01')
  const shared = { month: '2026-02', withMonthLabel: false, day, onDayChange: setDay }
  return <SteadyExampleStage id="calendar-heatmap">
    <div className="cx-heatmap-comparison">
      <h3>2026 年 2 月</h3>
      <section className="cx-finance"><h4>每日收益</h4>
        <CalendarHeatmap {...shared} data={dailyReturns} label="每日收益"
          color="var(--cx-market-red)" negativeColor="var(--cx-market-teal)"
          formatValue={v => (v > 0 ? '+' : '') + v + '%'} />
      </section>
      <section><h4>每日活动次数</h4>
        <CalendarHeatmap {...shared} data={dailyActivity} label="每日活动次数" formatValue={v => v + ' 次'} />
      </section>
      <p>0 表示已记录，— 表示缺失。</p>
    </div>
    <section className="cx-heatmap-year-example">
      <h3>2026 年构建活动</h3>
      <CalendarHeatmap startDate="2026-01-01" endDate="2026-12-31" data={buildActivity}
        label="每日构建次数" formatValue={value => value + ' 次'} />
    </section>
    <section className="cx-heatmap-year-example">
      <CalendarHeatmap variant="rings" label="每日复核目标" data={reviews} target={8}
        startDate="2028-02-01" endDate="2028-04-30" weekStartsOn={1} formatValue={v => v + ' 项'}
        day={reviewDay} onDayChange={setReviewDay} />
    </section>
  </SteadyExampleStage>
}
