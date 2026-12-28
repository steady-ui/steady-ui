import { AttachmentBar, Theme, type AttachmentItem } from '@steady-ui/studio'
import { useState } from 'react'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [files, setFiles] = useState<(string | AttachmentItem)[]>([
    '需求.md',
    { id: 'draft', name: '草图.png', status: 'error', error: '网络连接中断', size: 2048 },
    { id: 'data', name: '样本.csv', status: 'uploading', progress: 36 },
  ])
  const [retry, setRetry] = useState('')

  return (
    <Theme theme="light" windowType="browser">
      <AttachmentBar
        attachments={files}
        onRemove={index => setFiles(items => items.filter((_, i) => i !== index))}
        onRetry={item => setRetry(`已请求重试 ${item.name}`)}
      />
      {retry && <output>{retry}</output>}
      {files.length === 0 && <p>没有附件</p>}
    </Theme>
  )
}
