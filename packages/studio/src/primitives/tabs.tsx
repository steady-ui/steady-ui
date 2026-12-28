import { useRef, type ReactNode } from 'react'
import { reserveSwitchSpace } from '../tokens/switch-space'
import { Tabs as AriaTabs, TabList, Tab, TabPanel } from 'react-aria-components'
import './tabs.css'

export type TabItem<T extends string = string> = {
  value: T
  label: string
  disabled?: boolean
  content: ReactNode | (() => ReactNode)
}
export type TabsProps<T extends string = string> = {
  label: string
  items: readonly TabItem<T>[]
  value?: T
  defaultValue?: T
  onChange?: (value: T) => void
  actions?: ReactNode
}

export function Tabs<T extends string>({ label, items, value, defaultValue, onChange, actions }: TabsProps<T>) {
  const frame = useRef<HTMLDivElement>(null)
  return <AriaTabs ref={frame} data-steady-switch-region="" className="cx-tabs" selectedKey={value} defaultSelectedKey={defaultValue}
    onSelectionChange={key => {
      reserveSwitchSpace(frame.current)
      const item = items.find(item => item.value === key)
      if (item) onChange?.(item.value)
    }}>
    <div className="cx-tabs-header">
      <TabList className="cx-tab-list" aria-label={label}>
        {items.map(item => <Tab className="cx-tab" key={item.value} id={item.value}
          isDisabled={item.disabled}>{item.label}</Tab>)}
      </TabList>
      {actions}
    </div>
    {items.map(item => <TabPanel className="cx-tab-panel" id={item.value} key={item.value}>
      {() => typeof item.content === 'function' ? item.content() : item.content}
    </TabPanel>)}
  </AriaTabs>
}

export { Tabs as SteadyTabs }
