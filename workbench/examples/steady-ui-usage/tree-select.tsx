import { Theme, TreeSelect, type HierarchyOption } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const options: HierarchyOption[] = [
  { label: '软件', value: 'software', children: [{ label: '星河软件', value: 'star' }] },
  { label: '制造', value: 'industrial', children: [{ label: '华辰制造', value: 'huachen' }] },
  { label: '已归档', value: 'archived', disabled: true },
]

export default function Example() {
  return <Theme windowType="browser">
    <TreeSelect label="行业与标的" options={options} />
  </Theme>
}
