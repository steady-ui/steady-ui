import { FileTree, Theme } from '@steady-ui/studio'
import { useState } from 'react'
import '@steady-ui/studio/styles.css'

const paths = ['README.md', 'src/App.tsx', 'src/index.css']

export default function Example() {
  const [file, setFile] = useState('README.md')

  return (
    <Theme theme="light" windowType="browser">
      <FileTree paths={paths} active={file} onSelect={setFile} initialExpandedPaths={['src']} />
      <output>{file}</output>
    </Theme>
  )
}
