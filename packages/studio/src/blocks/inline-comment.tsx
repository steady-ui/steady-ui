import { useSteadyText } from '../tokens/locale'
import { useState } from 'react'
import { X } from 'lucide-react'
import { SteadyButton } from '../primitives/forms'
import './workflow.css'

export function SteadyInlineComment({ onSubmit, onCancel, autoFocus = false }: { onSubmit: (text: string) => void; onCancel: () => void; autoFocus?: boolean }) {
  const translate = useSteadyText()
  const [draft, setDraft] = useState('')
  return <form className="cx-comment-form" onSubmit={event => { event.preventDefault(); if (draft.trim()) { onSubmit(draft.trim()); setDraft('') } }}>
    <div className="cx-comment-head"><span>{translate('Inline comment', '行内评论')}</span><button className="cx-icon" type="button" aria-label={translate('Cancel comment', "取消评论")} onClick={onCancel}><X aria-hidden /></button></div>
    <textarea className="cx-field-input" rows={3} aria-label={translate('Inline comment', "行内评论")} placeholder={translate('Write a review comment…', "写下审查意见…")} autoFocus={autoFocus} value={draft} onChange={event => setDraft(event.currentTarget.value)} maxLength={240} />
    <SteadyButton type="submit" tone="solid" disabled={!draft.trim()}>{translate('Post comment', '发表评论')}</SteadyButton>
  </form>
}
