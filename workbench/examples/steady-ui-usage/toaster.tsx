import { Button, Theme, Toaster, notify } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return <Theme windowType="browser">
    <Toaster />
    <Button onClick={() => notify.success('报告已归档', { description: '可在研究档案中查看。' })}>归档报告</Button>
    <Button onClick={() => {
      const id = notify.error('导出失败', { duration: 0, action: {
        label: '重试',
        onClick: () => { notify.dismiss(id); notify.success('已导出 CSV') },
      } })
    }}>导出 CSV</Button>
  </Theme>
}
