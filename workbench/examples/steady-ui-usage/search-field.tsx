import { SearchField, Theme } from '@steady-ui/studio'
import { useState } from 'react'
import '@steady-ui/studio/styles.css'

const files = ['README.md', 'App.tsx', 'index.css']

export default function Example() {
  const [query, setQuery] = useState('')

  return (
    <Theme theme="light" windowType="browser">
      <SearchField label="搜索文件" value={query} onChange={setQuery} />
      <ul>
        {files
          .filter((file) => file.includes(query))
          .map((file) => (
            <li key={file}>{file}</li>
          ))}
      </ul>
    </Theme>
  )
}
