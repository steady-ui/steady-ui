import { SummaryItemGroup, SummaryItem, SummaryLabel, SummaryMeta, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return (
    <Theme theme="light" windowType="browser">
      <SummaryItemGroup>
        <SummaryItem>
          <SummaryLabel>变更文件</SummaryLabel>
          <SummaryMeta>2 个</SummaryMeta>
        </SummaryItem>
      </SummaryItemGroup>
    </Theme>
  )
}
