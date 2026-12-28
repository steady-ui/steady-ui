import { useState } from 'react'
import { Provider, Button, DeleteDialog, CalendarHeatmap, RadialBarChart, ComposerEditor } from '@steady-ui/studio'
import { AgentChat, AgentTodoFloat } from '@steady-ui/studio/agent'
import {
  DesktopSessionTemplate, SessionTemplate, ReviewTemplate, SettingsTemplate,
  StockWorkspaceTemplate, MarketBoardTemplate, PortfolioTemplate, QuantResearchTemplate,
} from '@steady-ui/studio/templates'
import '@steady-ui/studio/styles.css'

function Agent() {
  const [confirm, setConfirm] = useState(false)
  const [draft, setDraft] = useState('')
  return <>
    <Button onClick={() => setConfirm(true)}>Remove conversation</Button>
    <DeleteDialog open={confirm} onOpenChange={setConfirm} onConfirm={()=>{}} />
    <AgentChat messages={[]} value={draft} onChange={setDraft} onSubmit={() => {}} />
    <AgentTodoFloat todos={[{id:'t', content:'Verify',status:'in_progress'}]} />
  </>
}

function Charts() {
  return <>
    <CalendarHeatmap month="2026-01" data={{'2026-01-01':1}} />
    <CalendarHeatmap variant="rings" target={3} month="2026-01" data={{'2026-01-01':2}} />
    <RadialBarChart data={[{label:'Studio',value:4}]} />
  </>
}

function Editor() {
  const [text, setText] = useState('')
  return <ComposerEditor value={text} onChange={setText} onSubmit={() => {}} />
}

const views = {
  chat: Agent, charts: Charts, editor: Editor,
  desktop: DesktopSessionTemplate, session: SessionTemplate, review: ReviewTemplate,
  settings: SettingsTemplate, stocks: StockWorkspaceTemplate, board: MarketBoardTemplate,
  portfolio: PortfolioTemplate, research: QuantResearchTemplate,
}

export default function Locales() {
  const [locale, setLocale] = useState('en-US')
  const View = views[new URLSearchParams(location.search).get('view') as keyof typeof views]
  return <Provider locale={locale} theme="light" timeZone="America/New_York" windowType="browser" motion="reduced">
    <Button id="switch-language" onClick={() => setLocale(locale === 'en-US' ? 'zh-CN' : 'en-US')}>Language</Button>
    <div id="localized"><View /></div>
  </Provider>
}
