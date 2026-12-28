import { TagsInput, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return <Theme windowType="browser">
    <TagsInput label="策略标签" placeholder="输入后按 Enter 添加"
      defaultValue={['低波动']} suggestions={['低波动', '动量', '质量']} />
  </Theme>
}
