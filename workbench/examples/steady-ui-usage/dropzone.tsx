import { useState } from 'react'
import { Dropzone, FileUploadList, Theme, type AttachmentItem } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [files, setFiles] = useState<(AttachmentItem & { file: File })[]>([])
  function read(file: File, id: string) {
    const update = (state: Partial<AttachmentItem>) => setFiles(items => items.map(item => item.id === id ? { ...item, ...state } : item))
    update({ status: 'uploading', progress: undefined, error: undefined })
    const reader = new FileReader()
    reader.onprogress = event => update({ progress: event.lengthComputable ? event.loaded / event.total * 100 : undefined })
    reader.onload = () => update({ status: 'ready' })
    reader.onerror = () => update({ status: 'error', error: '文件读取失败' })
    reader.readAsArrayBuffer(file)
  }
  return <Theme windowType="browser">
    <Dropzone title="添加研究附件" description="拖放或选择 CSV、JSON 文件，单个文件最大 5 MB。"
      accept={['.csv', '.json']} maxSize={5_000_000} multiple onDrop={accepted => {
        for (const file of accepted) {
          const id = crypto.randomUUID()
          setFiles(items => [...items, { id, file, name: file.name, size: file.size, type: file.type }])
          read(file, id)
        }
      }} />
    <FileUploadList items={files} onRetry={(_, index) => read(files[index].file, files[index].id)}
      onRemove={item => setFiles(items => items.filter(file => file.id !== item.id))} />
  </Theme>
}
