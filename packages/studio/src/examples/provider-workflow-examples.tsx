import { useState } from 'react'
import { Provider, useFormat, Segmented, SearchField } from '../core-entry'
import { SteadyExampleStage } from './demo-stage'

export function ProviderExample() {
  return <SteadyExampleStage id="provider"><Example /></SteadyExampleStage>
}

function Example() {
  const [locale, setLocale] = useState('zh-CN')
  return <>
    <Segmented label="语言" value={locale} onChange={setLocale}
      options={[{ value: 'zh-CN', label: '中文' }, { value: 'en-US', label: 'English' }]} />
    <Provider locale={locale} currency={locale === 'en-US' ? 'USD' : 'CNY'} timeZone="UTC" density="compact">
      <Report />
    </Provider>
  </>
}

function Report() {
  const format = useFormat()
  const [term, setTerm] = useState('')
  return <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 9 }}>
    <output>{format.date(new Date('2026-09-01'))} · {format.currency(1280)}</output>
    <SearchField value={term} onChange={setTerm} />
  </div>
}
