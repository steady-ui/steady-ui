import { createRoot } from 'react-dom/client'
import { CashFlow, Theme } from '@steady-ui/studio/finance'
import '@steady-ui/studio/finance/styles.css'

const data = [{ label: 'Q1', operating: 5, investing: -2, financing: 1 }]

createRoot(document.getElementById('app')!).render(
  <Theme theme="light" windowType="browser">
    <CashFlow data={data} />
  </Theme>,
)
