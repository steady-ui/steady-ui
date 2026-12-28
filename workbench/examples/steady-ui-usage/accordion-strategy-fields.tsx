import { useState } from 'react'
import { Accordion, AccordionItem, Input, Button, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [open, setOpen] = useState(['rules'])
  return <Theme windowType="browser">
    <form>
      <Accordion label="策略参数分组" multiple value={open} onChange={setOpen}>
        <AccordionItem value="rules" title="交易规则">
          <label>调仓频率 <Input name="frequency" defaultValue="每月" /></label>
        </AccordionItem>
        <AccordionItem value="factors" title="因子设置">
          <label>因子名称 <Input name="factor" required /></label>
        </AccordionItem>
      </Accordion>
      <Button type="submit">保存草稿</Button>
    </form>
  </Theme>
}
