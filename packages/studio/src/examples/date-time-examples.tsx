import { useState } from 'react'
import { SteadyDateInput } from '../primitives/date-input'
import { SteadyMonthPickerInput, SteadyYearPickerInput } from '../primitives/period-picker-input'
import { SteadyTimeInput } from '../primitives/time-input'
import { SteadyDateTimePicker } from '../primitives/date-time-picker'
import { SteadyExampleStage as Stage } from './demo-stage'

export function DateInputExample() {
  const [date, setDate] = useState<string | null>('2026-03-06')
  return <Stage id="date-input">
    <SteadyDateInput label="回测基准日" description="可选 2026 年 3 月至 6 月。" value={date} onChange={setDate}
      min="2026-03-01" max="2026-06-30" clearable />
  </Stage>
}

export function MonthPickerInputExample() {
  return <Stage id="month-picker-input">
    <SteadyMonthPickerInput label="结算月份" defaultValue="2026-03" min="2025-10" max="2026-09" clearable />
  </Stage>
}

export function YearPickerInputExample() {
  const [year, setYear] = useState<number | null>(2026)
  return <Stage id="year-picker-input">
    <SteadyYearPickerInput label="报告年度" description="可选 2018 至 2032 年。" value={year} onChange={setYear}
      minYear={2018} maxYear={2032} clearable />
  </Stage>
}

export function TimeInputExample() {
  return <Stage id="time-input">
    <SteadyTimeInput label="任务执行时间" description="用 ↑ / ↓ 调整聚焦的时间段。" defaultValue="09:30:00"
      minTime="09:00" maxTime="16:00" withSeconds clearable />
  </Stage>
}

export function DateTimePickerExample() {
  const [value, setValue] = useState<string | null>('2026-03-06T09:30')
  return <Stage id="date-time-picker">
    <SteadyDateTimePicker label="计划执行时间" description="选择日期和时间后确认。" value={value} onChange={setValue} valueFormat="iso" />
  </Stage>
}
