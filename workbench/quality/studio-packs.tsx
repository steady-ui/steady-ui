import { useState } from 'react'
import { Provider, Button, Pagination, ComposerEditor, CalendarHeatmap, DateInput, useFormat } from '@steady-ui/studio'
import { defineLocale, jaJP, type LocalePack } from '@steady-ui/studio/locales'
import '@steady-ui/studio/styles/Button'
import '@steady-ui/studio/styles/Pagination'
import '@steady-ui/studio/styles/ComposerEditor'
import '@steady-ui/studio/styles/CalendarHeatmap'
import '@steady-ui/studio/styles/DateInput'

const french = defineLocale({
  locale: 'fr', fallback: 'en-US',
  messages: { previousPage: 'Précédente', nextPage: 'Suivante', pageNumber: 'Page {page}',
    previousMonth: 'Mois précédent', openCalendarFor: 'Ouvrir {name}' },
  labels: { 'Task description': 'Description', 'Calendar heatmap': 'Calendrier' },
})
const regional = defineLocale({locale: 'fr-ca', messages: {nextPage: 'Continuer'}, labels: {'Task description': 'Consigne'}})
const locales: readonly LocalePack[] = [regional, french, jaJP]

function Report() {
  const fmt = useFormat()
  const [draft, setDraft] = useState('')
  return <>
    <output id="number">{fmt.number(12345.6)}</output>
    <Pagination total={5} />
    <Provider messages={{nextPage:'Custom'}}><section id="override"><Pagination total={2}/></section></Provider>
    <DateInput label="Date" defaultValue="2026-04-01" />
    <ComposerEditor value={draft} onChange={setDraft} onSubmit={()=>{}} />
    <CalendarHeatmap month="2026-01" data={{'2026-01-01':1}} />
  </>
}

export default function Fixture() {
  const [locale, setLocale] = useState('fr-CA')
  return <>
    <Provider locales={locales} locale={locale} timeZone="UTC" portalContainer={document.getElementById('portal')}>
      {['fr-FR','fr-CA','ja-JP','zh-CN'].map(tag => <Button key={tag} onClick={() => setLocale(tag)}>{tag}</Button>)}
      <Report />
    </Provider>
    <Provider locale="fr-CA"><section id="isolated"><Pagination total={2}/></section></Provider>
  </>
}
