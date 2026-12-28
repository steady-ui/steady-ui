import { useState } from 'react'
import { Button, FileInput, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [filename, setFilename] = useState('')
  return <Theme windowType="browser">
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
  </Theme>
}
