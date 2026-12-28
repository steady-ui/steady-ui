import { Button, NavigationProgress, Theme, navigationProgress } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return <Theme windowType="browser">
    <NavigationProgress />
    <Button onClick={navigationProgress.start}>开始加载</Button>
    <Button onClick={() => navigationProgress.increment(25)}>推进 25%</Button>
    <Button onClick={navigationProgress.complete}>完成加载</Button>
  </Theme>
}
