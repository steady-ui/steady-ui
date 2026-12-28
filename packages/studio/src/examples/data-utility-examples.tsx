import { useState } from 'react'
import { Dropzone } from '../primitives/dropzone'
import { FileUploadList, type AttachmentItem } from '../primitives/attachments'
import { SteadyInput } from '../primitives/forms'
import { JsonInput } from '../primitives/json-input'
import { JsonViewer } from '../primitives/json-viewer'
import { Highlight, Kbd, Mark } from '../primitives/text-accents'
import { SteadyExampleStage } from './demo-stage'

export function JsonInputExample() {
  const [value, setValue] = useState('{"strategy":"momentum","lookbackDays":60,"benchmark":"沪深 300"}')
  return <SteadyExampleStage id="json-input">
    <JsonInput label="回测参数" description="编辑后失焦可检查语法。" value={value} onChange={setValue}
      autosize minRows={4} maxRows={8} validationError="JSON 语法有误，请检查引号、括号和逗号。" />
  </SteadyExampleStage>
}

export function JsonViewerExample() {
  return <SteadyExampleStage id="json-viewer">
    <JsonViewer data={{
      strategy: 'momentum',
      limits: { lookbackDays: 60, benchmark: null, fees: { commission: 0.0003, includeSlippage: true } },
      markets: ['沪市', '深市'],
    }} />
  </SteadyExampleStage>
}

export function DropzoneExample() {
  return <UploadQueueExample id="dropzone" />
}

export function FileUploadListExample() {
  return <UploadQueueExample id="file-upload-list" />
}

function UploadQueueExample({ id }: { id: string }) {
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
  return <SteadyExampleStage id={id}>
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
  </SteadyExampleStage>
}

export function HighlightExample() {
  const [term, setTerm] = useState('build')
  return <SteadyExampleStage id="highlight">
    <SteadyInput label="查找日志" value={term} onChange={event => setTerm(event.currentTarget.value)} />
    <p><Highlight highlight={term}>Build 默认配置已加载。下一步运行 build:watch。</Highlight></p>
  </SteadyExampleStage>
}

export function MarkExample() {
  return <SteadyExampleStage id="mark">
    <p>这次回测使用 <Mark>复权收盘价</Mark>，其中 3 个交易日 <Mark tone="danger">缺少报价</Mark>。</p>
    <p><Mark tone="info">基准待选</Mark> · <Mark tone="success">费率已确认</Mark> · <Mark tone="neutral">历史版本</Mark></p>
  </SteadyExampleStage>
}

export function KbdExample() {
  return <SteadyExampleStage id="kbd">
    <p>搜索命令 <Kbd size="md">⌘</Kbd> + <Kbd size="md">K</Kbd></p>
    <p>关闭面板 <Kbd>Esc</Kbd></p>
    <p>移动选项 <Kbd size="xs">↑</Kbd> <Kbd size="xs">↓</Kbd></p>
  </SteadyExampleStage>
}
