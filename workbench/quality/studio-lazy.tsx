import { useState } from 'react'
import { Provider, Button, DataGrid, DiffView, parsePatch, Toaster, notify } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const patch = `diff --git a/sample.txt b/sample.txt
--- a/sample.txt
+++ b/sample.txt
@@ -1 +1 @@
-waiting
+reviewed
`
const data = [{key:'Ada'}]

export default function LazyExample() {
  const [open, setOpen] = useState(false)
  const [compact, setCompact] = useState(true)
  // The same static imports as a business module. Rendering is conditional.
  const fileDiff = open ? parsePatch(patch)[0]?.metadata : undefined
  return <Provider locale="en-US" motion="reduced" density={compact ? 'compact' : 'comfortable'} portalContainer={document.getElementById('portal')}>
    <Button onClick={() => setOpen(!open)}>Toggle patch</Button>
    <Button onClick={() => setCompact(!compact)}>Toggle density</Button>
    <Button onClick={() => notify.success('Saved')}>Notify</Button>
    <Toaster />
    <DataGrid label="Team" getRowId={row=>row.key} data={data} columns={[{key:'key',header:'Member',width:146}]} />
    {fileDiff && <DiffView fileDiff={fileDiff} wrap />}
  </Provider>
}
