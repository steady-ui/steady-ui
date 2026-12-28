import { useRef, useState, type ReactNode } from 'react'
import './editor.css'

export type WritingStatus = 'draft' | 'published' | 'archived'
export type WritingSaveState = 'saved' | 'saving' | 'unsaved'
export type WritingMetadata = {
  title: string
  subtitle?: string
  status: WritingStatus
  topic?: string
  tags: readonly string[]
}
export type WritingHeaderProps = {
  value: WritingMetadata
  onChange: (value: WritingMetadata) => void
  cover?: ReactNode
  onReplaceCover?: () => void
  onRemoveCover?: () => void
  showSubtitle?: boolean
  saveState?: WritingSaveState
  className?: string
}

const saveLabels = { saved: '已保存', saving: '保存中…', unsaved: '未保存' } satisfies Record<WritingSaveState, string>

export function WritingSaveIndicator({ state }: { state: WritingSaveState }) {
  return <span className="jn-writing-save" data-state={state} role="status">{saveLabels[state]}</span>
}

export function NotesWritingHeader({ value, onChange, cover, onReplaceCover, onRemoveCover, showSubtitle = true, saveState, className }: WritingHeaderProps) {
  const [tag, setTag] = useState('')
  const tagInput = useRef<HTMLInputElement>(null)
  const nextTag = tag.trim().normalize('NFC')
  const canAddTag = Boolean(nextTag) && !value.tags.some(item => item.normalize('NFC') === nextTag)

  function addTag() {
    if (!canAddTag) return
    onChange({ ...value, tags: [...value.tags, nextTag] })
    setTag('')
    tagInput.current?.focus({ preventScroll: true })
  }

  return <header className={['jn-writing-header', className].filter(Boolean).join(' ')} aria-label="文章信息">
    {(cover != null || onReplaceCover) && <div className="jn-writing-cover">
      {cover != null && <div className="jn-writing-cover-media">{cover}</div>}
      <div className="jn-writing-cover-actions">
        {onReplaceCover && <button type="button" className="jn-button" onClick={onReplaceCover}>{cover == null ? '添加封面' : '更换封面'}</button>}
        {cover != null && onRemoveCover && <button type="button" className="jn-button" onClick={onRemoveCover}>移除封面</button>}
      </div>
    </div>}
    <div className="jn-writing-title" data-value={value.title || '无标题'}>
      <textarea rows={1} aria-label="文章标题" placeholder="无标题" value={value.title}
        onChange={event => onChange({ ...value, title: event.currentTarget.value })} />
    </div>
    {showSubtitle && <input className="jn-writing-subtitle" type="text" aria-label="副标题或导语" placeholder="添加副标题或导语"
      value={value.subtitle ?? ''} onChange={event => onChange({ ...value, subtitle: event.currentTarget.value })} />}
    <div className="jn-writing-metadata">
      <label className="jn-writing-field">
        <span>状态</span>
        <select value={value.status} onChange={event => onChange({ ...value, status: event.currentTarget.value as WritingStatus })}>
          <option value="draft">草稿</option>
          <option value="published">已发布</option>
          <option value="archived">已归档</option>
        </select>
      </label>
      <label className="jn-writing-field">
        <span>专题</span>
        <input type="text" value={value.topic ?? ''} placeholder="添加专题"
          onChange={event => onChange({ ...value, topic: event.currentTarget.value })} />
      </label>
      {saveState !== undefined && <WritingSaveIndicator state={saveState} />}
    </div>
    <div className="jn-writing-tags" role="group" aria-label="文章标签">
      {value.tags.length > 0 && <ul role="list">
        {value.tags.map((item, index) => <li key={item + '-' + index}>
          <span>{item}</span>
          <button type="button" aria-label={`移除标签 ${item}`} onClick={() => {
            onChange({ ...value, tags: value.tags.filter((_, position) => position !== index) })
            tagInput.current?.focus({ preventScroll: true })
          }}>×</button>
        </li>)}
      </ul>}
      <div className="jn-writing-tag-entry">
        <input ref={tagInput} type="text" aria-label="新标签" placeholder="添加标签" value={tag}
          onChange={event => setTag(event.currentTarget.value)} onKeyDown={event => {
            if (event.key !== 'Enter') return
            event.preventDefault()
            if (event.nativeEvent.isComposing || event.keyCode === 229) return
            addTag()
          }} />
        <button type="button" aria-label="添加标签" disabled={!canAddTag} onClick={addTag}>＋</button>
      </div>
    </div>
  </header>
}

export { NotesWritingHeader as WritingHeader }
