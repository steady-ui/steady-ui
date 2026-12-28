import { InlineComment, Button, Theme } from '@steady-ui/studio'
import { useState } from 'react'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [editing, setEditing] = useState(true)
  const [comment, setComment] = useState('')

  return (
    <Theme theme="light" windowType="browser">
      {editing ? (
        <InlineComment
          onSubmit={(text) => {
            setComment(text)
            setEditing(false)
          }}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <Button type="button" onClick={() => setEditing(true)}>
          添加评论
        </Button>
      )}
      {comment && <p>{comment}</p>}
    </Theme>
  )
}
