import { Pagination, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return <Theme windowType="browser"><Pagination total={12} defaultValue={1} /></Theme>
}
