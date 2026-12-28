import { useSteadyText } from '../tokens/locale'
import { useId, useRef } from 'react'
import { Check, ChevronLeft, ChevronRight, ImagePlus, X } from 'lucide-react'
import { buildAskUserSubmission, createAskUserAnswer, isAskUserAnswerComplete, isAskUserImageFile } from './ask-user-question-contract'
import type { AskUserAnswer, AskUserQuestion, AskUserSubmission } from './ask-user-question-contract'
import '../tokens/tokens.css'
import './ask-user-question.css'

export * from './ask-user-question-contract'

export interface SteadyAskUserQuestionProps {
  questions: readonly AskUserQuestion[]
  value: readonly AskUserAnswer[]
  onChange: (answers: AskUserAnswer[]) => void
  activeQuestion: number
  onActiveQuestionChange: (index: number) => void
  sourceMessageId: string
  onSubmit: (submission: AskUserSubmission, detail: { answers: AskUserAnswer[]; dismiss: boolean }) => void
  onSkip?: (index: number) => void
  onCancel?: () => void
  onFilesChange?: (questionIndex: number, files: readonly File[]) => void
  onInvalidFiles?: (files: readonly File[]) => void
  disabled?: boolean
}

/** Controlled multi-question prompt card with answer/progress state owned by the caller.
 * Uploaded File objects stay with the caller; this view only stores metadata.
 */
export function SteadyAskUserQuestion({ questions, value, onChange, activeQuestion, onActiveQuestionChange,
  sourceMessageId, onSubmit, onSkip, onCancel, onFilesChange, onInvalidFiles, disabled = false }: SteadyAskUserQuestionProps) {
  const translate = useSteadyText()
  const headingId = useId()
  const fileInput = useRef<HTMLInputElement>(null)
  const composing = useRef(false)
  if (!questions.length) return null
  const index = Math.min(Math.max(activeQuestion, 0), questions.length - 1)
  const question = questions[index]
  const answers = questions.map((_, i) => value[i] ?? createAskUserAnswer())
  const answer = answers[index]
  const media = question.inputKind === 'visual' || question.inputKind === 'upload'
  const compact = media || !question.allowCustomText
  const padded = question.inputKind === 'free_text' || questions.some(q => q.inputKind === 'visual' || q.inputKind === 'upload' || !q.allowCustomText)
  const last = index === questions.length - 1
  const hasAnswer = !!(answer.selectedOptions.length || answer.customText.trim() || answer.files.length)
  const blocked = disabled || !isAskUserAnswerComplete(question, answer) || (last && questions.some((q, i) => !isAskUserAnswerComplete(q, answers[i])))
  const submit = (next: AskUserAnswer[], dismiss: boolean) => onSubmit(buildAskUserSubmission(sourceMessageId, questions, next), { answers: next, dismiss })
  const advance = (next = answers) => {
    if (blocked) return
    const current = next[index]
    if (!current.selectedOptions.length && !current.customText.trim() && !current.files.length) onSkip?.(index)
    if (last) submit(next, false)
    else onActiveQuestionChange(index + 1)
  }
  const update = (next: AskUserAnswer) => {
    const updated = answers.map((item, i) => i === index ? next : item)
    onChange(updated)
    return updated
  }
  const choose = (optionIndex: number) => {
    if (disabled) return
    const option = question.options[optionIndex]
    const selectedOptions = question.type === 'multi_select'
      ? answer.selectedOptions.includes(option) ? answer.selectedOptions.filter(item => item !== option) : [...answer.selectedOptions, option]
      : [option]
    const next = update({ selectedOptions, customText: question.type === 'multi_select' ? answer.customText : '', files: [],
      selectedVisualAssetId: question.inputKind === 'visual' ? question.visualOptions?.[optionIndex].assetId ?? null : null })
    if (question.type === 'single_select') advance(next)
  }
  const dismiss = () => { if (!disabled) { onCancel?.(); submit(answers, true) } }
  return <section className="cx-ask-card" data-question-kind={question.inputKind} data-question-type={question.type} aria-labelledby={headingId}>
    <form className="cx-ask-form" data-padded={padded} onSubmit={event => { event.preventDefault(); advance() }}
      onCompositionStart={() => { composing.current = true }} onCompositionEnd={() => { composing.current = false }}
      onKeyDown={event => {
        if (event.defaultPrevented || event.nativeEvent.isComposing || composing.current || disabled) return
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); dismiss() }
        if (question.inputKind === 'text' && !(event.target instanceof HTMLInputElement) && !(event.target instanceof HTMLTextAreaElement)
          && !event.metaKey && !event.ctrlKey && !event.altKey && /^[1-9]$/.test(event.key) && Number(event.key) <= question.options.length) {
          event.preventDefault(); choose(Number(event.key) - 1)
        }
      }}>
      <div className="cx-ask-header"><h3 className="cx-ask-title" id={headingId}>{question.question}</h3>
        <div className="cx-ask-header-actions">
          {questions.length > 1 && <div className="cx-ask-progress">
            <button className="cx-ask-nav" type="button" aria-label={translate('Previous question', "上一题")} disabled={!index || disabled} onClick={() => onActiveQuestionChange(index - 1)}><ChevronLeft aria-hidden /></button>
            <span>{index + 1} / {questions.length}</span>
            <button className="cx-ask-nav" type="button" aria-label={translate('Next question', "下一题")} disabled={last || blocked} onClick={() => advance()}><ChevronRight aria-hidden /></button>
          </div>}
          <button className="cx-ask-close" type="button" aria-label={translate('Close and save answers', "关闭并保存已有回答")} disabled={disabled} onClick={dismiss}><X aria-hidden /></button>
        </div>
      </div>
      {question.type === 'multi_select' && <p className="cx-ask-hint">{translate('Select all that apply', '可选择多项')}</p>}
      <div className="cx-ask-body" data-media={media}>
        {question.inputKind === 'text' && <fieldset key={index} className="cx-ask-options" aria-label={question.question} disabled={disabled}>
          {question.options.map((option, optionIndex) => <button className="cx-ask-option" key={optionIndex} type="button" autoFocus={optionIndex === 0} aria-pressed={answer.selectedOptions.includes(option)} disabled={disabled}
            onClick={() => choose(optionIndex)} onKeyDown={event => {
              if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
              event.preventDefault()
              const sibling = event.key === 'ArrowDown' ? event.currentTarget.nextElementSibling : event.currentTarget.previousElementSibling
              if (sibling instanceof HTMLButtonElement) sibling.focus()
            }}>
            {question.type === 'multi_select' && <span className="cx-ask-check" data-checked={answer.selectedOptions.includes(option)} aria-hidden><Check /></span>}
            <span className="cx-ask-option-label">{option}</span>
            {question.type === 'single_select' && <ChevronRight className="cx-ask-option-arrow" aria-hidden />}
          </button>)}
        </fieldset>}
        {media && <div className="cx-ask-media"><div className="cx-ask-media-root"><div className="cx-ask-media-frame"><div className="cx-ask-media-scroll" role="group" aria-label={question.question}>
          {question.imageUpload && <button className="cx-ask-visual cx-ask-upload" type="button" aria-label={translate('Upload photo', "上传照片")} disabled={disabled} onClick={() => fileInput.current?.click()}>
            <span className="cx-ask-visual-image"><ImagePlus aria-hidden /></span>{question.inputKind === 'visual' && <span className="cx-ask-visual-label">{translate('Upload photo', '上传照片')}</span>}
          </button>}
          {answer.files.map((file, fileIndex) => <button key={file.id ?? `${file.name}-${fileIndex}`} className="cx-ask-visual" type="button" aria-label={translate("Remove {name}", "移除 {name}", { name: file.name })} disabled={disabled}
            aria-pressed="true" onClick={() => update({ ...answer, files: answer.files.filter((_, i) => i !== fileIndex) })}>
            <span className="cx-ask-visual-image"><ImagePlus aria-hidden /><span className="cx-ask-visual-check" aria-hidden><Check /></span></span>
            <span className="cx-ask-visual-label">{file.name}</span>
          </button>)}
          {question.visualOptions?.map((option, optionIndex) => <button key={option.assetId} autoFocus={optionIndex === 0 && !question.imageUpload} className="cx-ask-visual" type="button" aria-label={option.label}
            aria-pressed={answer.selectedVisualAssetId === option.assetId} disabled={disabled} onClick={() => choose(optionIndex)}>
            <span className="cx-ask-visual-image"><img src={option.imageUrl} alt="" loading="lazy" draggable={false} />
              {answer.selectedVisualAssetId === option.assetId && <span className="cx-ask-visual-check" aria-hidden><Check /></span>}</span>
            <span className="cx-ask-visual-label">{option.label}</span>
          </button>)}
        </div></div></div></div>}
        {question.inputKind === 'free_text' && answer.files.length > 0 && <div className="cx-ask-attachments">{answer.files.map((file, i) => <button key={file.id ?? i} type="button" disabled={disabled}
          onClick={() => update({ ...answer, files: answer.files.filter((_, n) => n !== i) })} aria-label={translate("Remove {name}", "移除 {name}", { name: file.name })}>{file.name} ×</button>)}</div>}
        <div className="cx-ask-footer" data-media={media} data-upload={question.inputKind === 'upload'} data-separated={!media && (question.type === 'single_select' && question.inputKind !== 'free_text' || compact || question.options.length > 4)}
          data-multi-separated={!media && question.type === 'multi_select' && (compact || question.options.length > 4)}>
          <div className="cx-ask-answer-row" data-compact={compact} data-highlight={question.inputKind !== 'free_text' && !!answer.customText.trim()}>
            {question.type === 'multi_select' && question.allowCustomText && <span className="cx-ask-check" data-checked={!!answer.customText.trim()} aria-hidden><Check /></span>}
            <div className="cx-ask-answer-content">
              {question.inputKind === 'free_text' && <button className="cx-ask-nav" type="button" aria-label={translate('Add attachment', "添加附件")} disabled={disabled} onClick={() => fileInput.current?.click()}><ImagePlus aria-hidden /></button>}
              {question.allowCustomText && <input key={index} autoFocus={question.inputKind === 'free_text'} className="cx-ask-input" type="text" name="imagegen-custom-answer" aria-label={question.freeTextPlaceholder || question.question}
                placeholder={question.freeTextPlaceholder || translate('Enter an answer', '输入回答')} disabled={disabled} value={answer.customText}
                onChange={event => {
                  const customText = event.currentTarget.value, hasText = !!customText.trim()
                  update({ ...answer, customText, selectedOptions: hasText && question.type === 'single_select' ? [] : answer.selectedOptions,
                    selectedVisualAssetId: hasText ? null : answer.selectedVisualAssetId,
                    files: hasText && question.inputKind !== 'upload' && question.inputKind !== 'free_text' ? [] : answer.files })
                }} onKeyDown={event => {
                  if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && !composing.current) { event.preventDefault(); advance() }
                }} />}
              <button className="cx-ask-next" type="submit" disabled={blocked} data-primary={hasAnswer || question.inputKind === 'upload'}>{!hasAnswer && question.inputKind !== 'upload' ? translate('Skip', '跳过') : translate('Next', '下一步')}</button>
            </div>
          </div>
        </div>
      </div>
      <input ref={fileInput} type="file" hidden multiple accept={question.inputKind === 'free_text' ? undefined : 'image/*'} disabled={disabled}
        onChange={event => {
          const selected = Array.from(event.currentTarget.files ?? [])
          event.currentTarget.value = ''
          if (disabled || !selected.length) return
          const accepted = question.inputKind === 'free_text' ? selected : selected.filter(file => isAskUserImageFile({ name: file.name, mimeType: file.type }))
          const rejected = selected.filter(file => !accepted.includes(file))
          if (rejected.length) onInvalidFiles?.(rejected)
          if (!accepted.length) return
          const keepAnswer = question.inputKind === 'upload' || question.inputKind === 'free_text'
          update({ ...(keepAnswer ? answer : createAskUserAnswer()), files: [...answer.files, ...accepted.map((file, i) => ({ id: `${index}:${file.name}:${file.lastModified}:${answer.files.length + i}`, name: file.name, mimeType: file.type }))] })
          onFilesChange?.(index, accepted)
        }} />
    </form>
  </section>
}
