import { useState } from 'react'
import {
  Checkbox,
  SettingsPopover,
  SettingsPopoverContent,
  SettingsPopoverTitle,
  SettingsPopoverTrigger,
  Theme,
} from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [showHidden, setShowHidden] = useState(true)
  return (
    <Theme theme="light" windowType="browser">
      <SettingsPopover>
        <SettingsPopoverTrigger>显示设置</SettingsPopoverTrigger>
        <SettingsPopoverContent>
          <SettingsPopoverTitle>文件列表</SettingsPopoverTitle>
          <Checkbox label="显示隐藏文件" checked={showHidden} onChange={setShowHidden} />
        </SettingsPopoverContent>
      </SettingsPopover>
    </Theme>
  )
}
