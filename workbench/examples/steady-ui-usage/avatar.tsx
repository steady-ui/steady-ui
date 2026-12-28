import { Avatar, AvatarGroup, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return <Theme windowType="browser">
    <AvatarGroup max={3}>
      <Avatar name="Lin Qiao" tone="info" />
      <Avatar name="陈默" tone="success" />
      <Avatar name="Rei Ito" tone="warning" />
      <Avatar name="谢宁" />
    </AvatarGroup>
  </Theme>
}
