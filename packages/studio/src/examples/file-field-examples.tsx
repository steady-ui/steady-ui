import { useState } from 'react'
import { FileButton, FileInput } from '../primitives/file-selection'
import { PasswordInput } from '../primitives/password-input'
import { SteadyButton as Button } from '../primitives/forms'
import { SteadyExampleStage as Stage } from './demo-stage'

export function FileInputExample() {
  const [filename, setFilename] = useState('')
  return <Stage id="file-input">
    <form aria-label="研究数据导入" style={{ display: 'grid', gap: 8 }} onReset={() => setFilename('')}
      onSubmit={event => {
        event.preventDefault()
        const file = new FormData(event.currentTarget).get('researchFile')
        setFilename(file instanceof File ? file.name : '')
      }}>
      <FileInput label="研究数据" help="CSV 或 JSON" name="researchFile" accept=".csv,.json" required />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        <Button type="submit">确认文件</Button>
        <Button type="reset" tone="outline">重置</Button>
      </div>
      <output aria-label="已确认文件" style={{ overflowWrap: 'anywhere' }}>{filename}</output>
    </form>
  </Stage>
}

export function FileButtonExample() {
  const [names, setNames] = useState<string[]>([])
  return <Stage id="file-button">
    <div style={{ display: 'grid', justifyItems: 'start', gap: 8 }}>
      <FileButton multiple accept=".csv,.pdf,.txt" onChange={files => setNames(current => [...current, ...files.map(file => file.name)])}>
        {trigger => <Button {...trigger} tone="outline">选择研究附件</Button>}
      </FileButton>
      <output aria-label="已选附件" style={{ overflowWrap: 'anywhere' }}>{names.join('、')}</output>
    </div>
  </Stage>
}

export function PasswordInputExample() {
  return <Stage id="password-input">
    <PasswordInput label="演示密码" name="password" autoComplete="current-password" defaultValue="demo-1234" />
  </Stage>
}
