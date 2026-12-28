import { useState } from 'react'
import { Button, FileInput, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [files, setFiles] = useState<File[]>([])
  return <Theme windowType="browser">
    <form aria-label="批量导入" onReset={() => setFiles([])}>
      <FileInput multiple label="研究数据集" name="datasets" accept=".csv" value={files} onChange={setFiles} />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
        <Button type="button" onClick={() => setFiles([
          new File(['symbol,value\nXH,18'], '样例.csv', { type: 'text/csv' }),
        ])}>载入样例</Button>
        <Button type="reset" tone="outline">重置选择</Button>
      </div>
    </form>
  </Theme>
}
