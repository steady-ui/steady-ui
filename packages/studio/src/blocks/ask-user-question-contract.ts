/**
 * Controlled wire parser and formatter for multi-step user question cards.
 * Keep serialization and validation separate from the React view.
 */
export type AskUserQuestionType = 'single_select' | 'multi_select'
export type AskUserInputKind = 'text' | 'free_text' | 'visual' | 'upload'

export interface AskUserVisualOption {
  assetId: string
  label: string
  imageUrl: string
}

export interface AskUserQuestion {
  inputKind: AskUserInputKind
  type: AskUserQuestionType
  question: string
  options: readonly string[]
  freeTextPlaceholder: string
  allowCustomText: boolean
  visualOptions?: readonly AskUserVisualOption[]
  // The release validates sources on input, then intentionally drops them.
  imageUpload?: { required: boolean }
}

export interface AskUserFile {
  id?: string
  name: string
  mimeType: string
}

export interface AskUserAnswer {
  selectedOptions: string[]
  customText: string
  files: AskUserFile[]
  selectedVisualAssetId: string | null
}

export interface AskUserSubmission {
  prompt: string
  messageMetadata: {
    message_submission_source: 'ask_user_input'
    serialization_metadata: { custom_symbol_offsets: never[]; render_format: 'markdown' }
    ask_user_input_v2_response: {
      source_message_id: string
      answers: { question_index: number; selected_visual_asset_ids: string[] }[]
    }
  }
  attachments: AskUserFile[]
}

function invalid(path: string, explanation: string): never {
  throw new Error(`Invalid ask_user_input_v2 ${path}: ${explanation}`)
}

function record(value: unknown, path: string): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) invalid(path, 'expected object')
  return value as Record<string, unknown>
}

function string(value: unknown, path: string, nonempty = false): string {
  if (typeof value !== 'string' || (nonempty && !value.trim())) invalid(path, nonempty ? 'expected nonempty string' : 'expected string')
  return value
}

function absent(value: unknown, path: string): void {
  if (value !== undefined) invalid(path, 'must be absent')
}

function optionStrings(value: unknown, path: string): string[] {
  if (!Array.isArray(value) || value.length < 2 || value.length > 15) invalid(path, 'expected 2–15 options')
  return Array.from(value).map((item, index) => string(item, `${path}[${index}]`, true))
}

function imageUpload(value: unknown, path: string, required: boolean): { required: boolean } {
  const upload = record(value, path)
  if (upload.required !== required) invalid(`${path}.required`, `expected ${required}`)
  const sources = upload.sources
  if (!Array.isArray(sources) || !sources.length || Array.from(sources).some(source => source !== 'camera' && source !== 'gallery') || new Set(sources).size !== sources.length) {
    invalid(`${path}.sources`, 'expected unique camera/gallery sources, at least one')
  }
  return { required }
}

function normalizeQuestion(raw: unknown, index: number): AskUserQuestion {
  const path = `questions[${index}]`
  const value = record(raw, path)
  const question = string(value.question, `${path}.question`, true)
  if (value.allow_custom_text !== undefined && typeof value.allow_custom_text !== 'boolean') invalid(`${path}.allow_custom_text`, 'expected boolean')
  if (value.free_text_placeholder !== undefined) string(value.free_text_placeholder, `${path}.free_text_placeholder`)

  if (value.type === 'free_text') {
    if (value.allow_custom_text !== undefined && value.allow_custom_text !== true) invalid(`${path}.allow_custom_text`, 'free_text requires true or absent')
    absent(value.options, `${path}.options`)
    absent(value.visual_options, `${path}.visual_options`)
    absent(value.image_upload, `${path}.image_upload`)
    return { inputKind: 'free_text', type: 'single_select', question, options: [], freeTextPlaceholder: string(value.free_text_placeholder, `${path}.free_text_placeholder`, true), allowCustomText: true }
  }

  if (value.type === 'image_upload') {
    absent(value.options, `${path}.options`)
    absent(value.free_text_placeholder, `${path}.free_text_placeholder`)
    return { inputKind: 'upload', type: 'single_select', question, options: [], imageUpload: imageUpload(value.image_upload, `${path}.image_upload`, true), freeTextPlaceholder: '', allowCustomText: value.allow_custom_text === true }
  }

  if (value.type !== 'single_select' && value.type !== 'multi_select') invalid(`${path}.type`, 'expected single_select, multi_select, free_text, or image_upload')
  // Disabling custom text accepts an absent placeholder; otherwise it must be nonempty.
  const allowCustomText = value.allow_custom_text !== false
  if (allowCustomText && (typeof value.free_text_placeholder !== 'string' || !value.free_text_placeholder.trim())) invalid(`${path}.free_text_placeholder`, 'required when custom text is enabled')
  const freeTextPlaceholder = allowCustomText ? (value.free_text_placeholder as string) : ''

  if (value.visual_options !== undefined) {
    if (value.type !== 'single_select') invalid(`${path}.type`, 'visual questions require single_select')
    if (!Array.isArray(value.visual_options) || value.visual_options.length < 2 || value.visual_options.length > 15) invalid(`${path}.visual_options`, 'expected 2–15 visual options')
    const visualOptions = Array.from(value.visual_options).map((item, optionIndex) => {
      const visualPath = `${path}.visual_options[${optionIndex}]`
      const option = record(item, visualPath)
      return { assetId: string(option.asset_id, `${visualPath}.asset_id`, true), label: string(option.label, `${visualPath}.label`, true), imageUrl: string(option.image_url, `${visualPath}.image_url`, true) }
    })
    if (new Set(visualOptions.map(option => option.assetId.trim())).size !== visualOptions.length) invalid(`${path}.visual_options`, 'asset IDs must be unique after trimming')
    if (value.options !== undefined) {
      const options = optionStrings(value.options, `${path}.options`)
      if (options.length !== visualOptions.length || options.some((option, optionIndex) => option.trim() !== visualOptions[optionIndex].label.trim())) invalid(`${path}.options`, 'must match visual option labels in order after trimming')
    }
    const upload = value.image_upload == null ? undefined : imageUpload(value.image_upload, `${path}.image_upload`, false)
    return { inputKind: 'visual', type: 'single_select', question, options: visualOptions.map(option => option.label), visualOptions, imageUpload: upload, freeTextPlaceholder, allowCustomText }
  }

  absent(value.image_upload, `${path}.image_upload`)
  return { inputKind: 'text', type: value.type, question, options: optionStrings(value.options, `${path}.options`), freeTextPlaceholder, allowCustomText }
}

/** Accept a raw questions array or the complete imagegen v2 widget envelope. */
export function normalizeAskUserQuestions(raw: unknown): AskUserQuestion[] {
  let questions = raw
  if (!Array.isArray(raw)) {
    const widget = record(raw, 'widget')
    if (widget.type !== 'client_defined_widget') invalid('widget.type', 'expected client_defined_widget')
    if (widget.category !== 'ask_user_input_v2' && widget.category !== 'imagegen_ask_user_input_preview') invalid('widget.category', 'expected ask_user_input_v2 or imagegen_ask_user_input_preview')
    const data = record(widget.data, 'widget.data')
    if (data.widget_type !== 'imagegen_ask_user_input') invalid('widget.data.widget_type', 'expected imagegen_ask_user_input')
    questions = data.questions
  }
  if (!Array.isArray(questions) || questions.length < 1) invalid('questions', 'expected at least one question')
  return Array.from(questions).map(normalizeQuestion)
}

export function createAskUserAnswer(): AskUserAnswer {
  return { selectedOptions: [], customText: '', files: [], selectedVisualAssetId: null }
}

/** Exact Ymp9.cb classifier, including its non-image MIME extension fallback. */
export function isAskUserImageFile(file: Pick<AskUserFile, 'name' | 'mimeType'>): boolean {
  const mime = file.mimeType.toLowerCase()
  if (mime.startsWith('image/')) return ['image/gif', 'image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/x-png'].includes(mime)
  const dot = file.name.lastIndexOf('.')
  return dot >= 0 && dot !== file.name.length - 1 && ['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(file.name.slice(dot + 1).toLowerCase())
}

/**
 * Required-answer guard: only upload questions require a ready attachment.
 * Here files are caller-confirmed ready attachments; pending upload,
 * streaming and submission guards belong to the host's controlled props.
 */
export function isAskUserAnswerComplete(question: AskUserQuestion, answer: AskUserAnswer): boolean {
  return question.inputKind !== 'upload' || answer.files.length > 0
}

function escapeMarkdown(value: string): string {
  return value.replace(/[\\`*_[\]{}()#+\-.!>|~]/g, '\\$&')
}

/** Build a structured submission payload with built-in English fallback formatting. */
export function buildAskUserSubmission(sourceMessageId: string, questions: readonly AskUserQuestion[], answers: readonly AskUserAnswer[]): AskUserSubmission {
  const response = questions.map((question, index) => {
    const answer = answers[index]
    if (!answer) return []
    const customText = answer.customText.trim()
    const files = answer.files.map(file => `Use the attached ${isAskUserImageFile(file) ? 'image' : 'file'}: ${file.name}`)
    if (question.inputKind === 'free_text') return [...(customText ? [customText] : []), ...files]
    if (customText) return question.type === 'single_select' ? [customText] : [...answer.selectedOptions, customText]
    const visual = question.inputKind === 'visual' ? question.visualOptions?.find(option => option.assetId === answer.selectedVisualAssetId) : undefined
    return visual ? [visual.label] : answer.selectedOptions.length ? answer.selectedOptions : files
  })
  const seen = new Set<string | undefined>()
  const attachments = questions.flatMap((_, index) => answers[index]?.files ?? []).filter(file => {
    if (seen.has(file.id)) return false
    seen.add(file.id)
    return true
  })
  return {
    prompt: response.every(parts => !parts.length) ? 'Questions skipped' : questions.map((question, index) => `**${escapeMarkdown(question.question.trim())}**\n${response[index].length ? response[index].map(part => escapeMarkdown(part.trim())).join(', ') : 'No selection'}`).join('\n\n'),
    messageMetadata: {
      message_submission_source: 'ask_user_input',
      serialization_metadata: { custom_symbol_offsets: [], render_format: 'markdown' },
      ask_user_input_v2_response: {
        source_message_id: sourceMessageId,
        answers: questions.map((question, index) => ({ question_index: index, selected_visual_asset_ids: question.inputKind === 'visual' ? (question.visualOptions ?? []).flatMap(option => option.assetId === answers[index]?.selectedVisualAssetId ? [option.assetId] : []) : [] })),
      },
    },
    attachments,
  }
}
