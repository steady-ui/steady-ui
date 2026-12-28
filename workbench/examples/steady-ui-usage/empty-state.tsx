import { EmptyState, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return (
    <Theme theme="light" windowType="browser">
      <EmptyState title="还没有文件" description="上传文件后，它会显示在这里。" />
    </Theme>
  )
}
