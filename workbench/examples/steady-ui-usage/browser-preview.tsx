import { BrowserPreview, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const page =
  '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="white"/><text x="20" y="36">Hello</text></svg>'
const src = 'data:image/svg+xml,' + encodeURIComponent(page)

export default function Example() {
  return (
    <Theme theme="light" windowType="browser">
      <BrowserPreview src={src} alt="页面预览，上方写有 Hello" />
    </Theme>
  )
}
