import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  normalizeAskUserQuestions, createAskUserAnswer, buildAskUserSubmission,
  isAskUserImageFile, isAskUserAnswerComplete,
} from '../../packages/studio/src/blocks/ask-user-question-contract.ts'

const text = { type: 'single_select', question: 'Choose a direction', options: [' A ', 'B'], free_text_placeholder: 'Your direction' }
const visual = { type: 'single_select', question: 'Choose an image', allow_custom_text: false, visual_options: [
  { asset_id: 'first', label: 'First', image_url: '/first.png' },
  { asset_id: 'second', label: 'Second', image_url: '/second.png' },
] }
const upload = { type: 'image_upload', question: 'Upload a reference', image_upload: { required: true, sources: ['camera', 'gallery'] } }
const free = { type: 'free_text', question: 'Add details', free_text_placeholder: 'Your details' }
const normalize = value => normalizeAskUserQuestions([value])[0]
const answer = patch => ({ ...createAskUserAnswer(), ...patch })

test('KKku rejects sparse JS arrays like the release Zod array parser', () => {
  assert.throws(() => normalizeAskUserQuestions(Array(1)), /expected object/)
  assert.throws(() => normalize({ ...text, options: Array(2) }), /expected nonempty string/)
  assert.throws(() => normalize({ ...visual, visual_options: Array(2) }), /expected object/)
  assert.throws(() => normalize({ ...upload, image_upload: { required: true, sources: Array(1) } }), /unique camera\/gallery/)
})

test('KKku accepts all four forms and preserves non-trimmed source strings', () => {
  const questions = normalizeAskUserQuestions([text, { ...text, type: 'multi_select' }, free, visual, upload])
  assert.deepEqual(questions.map(item => item.inputKind), ['text', 'text', 'free_text', 'visual', 'upload'])
  assert.deepEqual(questions[0].options, [' A ', 'B'])
  assert.equal(questions[0].allowCustomText, true)
  assert.deepEqual(questions[2], { inputKind: 'free_text', type: 'single_select', question: 'Add details', options: [], freeTextPlaceholder: 'Your details', allowCustomText: true })
  assert.deepEqual(questions[3].options, ['First', 'Second'])
  assert.equal(questions[3].imageUpload, undefined)
  assert.deepEqual(questions[4].imageUpload, { required: true })
  assert.equal(questions[4].allowCustomText, false)
})

test('KKku._ requires a placeholder when custom text is enabled, not disabled', () => {
  assert.throws(() => normalize({ ...text, free_text_placeholder: undefined }), /required when custom text is enabled/)
  assert.throws(() => normalize({ ...text, allow_custom_text: true, free_text_placeholder: ' ' }), /required when custom text is enabled/)
  assert.equal(normalize({ ...text, allow_custom_text: false, free_text_placeholder: undefined }).freeTextPlaceholder, '')
  assert.equal(normalize({ ...text, allow_custom_text: false }).freeTextPlaceholder, '')
})

test('KKku validates the complete widget envelope and at least one question', () => {
  const widget = { type: 'client_defined_widget', category: 'ask_user_input_v2', data: { widget_type: 'imagegen_ask_user_input', questions: [text] } }
  assert.deepEqual(normalizeAskUserQuestions(widget), [normalize(text)])
  assert.deepEqual(normalizeAskUserQuestions({ ...widget, category: 'imagegen_ask_user_input_preview' }), [normalize(text)])
  for (const value of [null, {}, [], { ...widget, type: 'other' }, { ...widget, category: 'ask_user_input' }, { ...widget, data: { ...widget.data, widget_type: 'other' } }]) assert.throws(() => normalizeAskUserQuestions(value), /Invalid ask_user_input_v2/)
})

test('KKku text options have inclusive 2–15 bounds and reject blank strings', () => {
  for (const count of [2, 15]) assert.equal(normalize({ ...text, options: Array.from({ length: count }, (_, i) => `${i}`) }).options.length, count)
  for (const options of [[], ['one'], Array(16).fill('option'), ['one', ' '], ['one', 2]]) assert.throws(() => normalize({ ...text, options }))
  for (const question of ['', ' ', 2]) assert.throws(() => normalize({ ...text, question }))
  assert.throws(() => normalize({ ...text, allow_custom_text: 'yes' }))
  assert.throws(() => normalize({ ...text, image_upload: null }))
})

test('KKku free text accepts no options or upload config', () => {
  for (const patch of [{ free_text_placeholder: '' }, { free_text_placeholder: ' ' }, { allow_custom_text: false }, { options: [] }, { visual_options: [] }, { image_upload: null }]) assert.throws(() => normalize({ ...free, ...patch }))
})

test('KKku visual accepts omitted options and compares supplied labels after trim', () => {
  assert.deepEqual(normalize({ ...visual, options: [' First ', 'Second'] }).options, ['First', 'Second'])
  assert.deepEqual(normalize({ ...visual, image_upload: null }).imageUpload, undefined)
  assert.deepEqual(normalize({ ...visual, image_upload: { required: false, sources: ['gallery'] } }).imageUpload, { required: false })
  for (const patch of [
    { type: 'multi_select' }, { options: ['Second', 'First'] }, { options: ['First', 'Second', 'Third'] },
    { visual_options: [visual.visual_options[0]] },
    { visual_options: [visual.visual_options[0], { ...visual.visual_options[1], asset_id: ' first ' }] },
    { visual_options: [visual.visual_options[0], { ...visual.visual_options[1], image_url: ' ' }] },
    { image_upload: { required: true, sources: ['gallery'] } },
  ]) assert.throws(() => normalize({ ...visual, ...patch }))
})

test('KKku upload validates unique camera/gallery sources and drops them after normalization', () => {
  assert.deepEqual(normalize(upload).imageUpload, { required: true })
  assert.equal(normalize({ ...upload, allow_custom_text: true }).allowCustomText, true)
  for (const sources of [[], ['camera', 'camera'], ['files'], ['camera', 'files']]) assert.throws(() => normalize({ ...upload, image_upload: { required: true, sources } }))
  for (const patch of [{ image_upload: { required: false, sources: ['gallery'] } }, { options: [] }, { free_text_placeholder: '' }]) assert.throws(() => normalize({ ...upload, ...patch }))
})

test('Ymp9.cb rejects unsupported image MIME and uses extension fallback for other MIME', () => {
  for (const mimeType of ['image/gif', 'image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/x-png', 'IMAGE/PNG']) assert.equal(isAskUserImageFile({ name: 'no-extension', mimeType }), true)
  for (const mimeType of ['image/svg+xml', 'image/avif', 'image/heic']) assert.equal(isAskUserImageFile({ name: 'reference.png', mimeType }), false)
  for (const name of ['photo.PNG', '.jpg', 'photo.jpeg', 'photo.gif', 'photo.webp']) assert.equal(isAskUserImageFile({ name, mimeType: '' }), true)
  assert.equal(isAskUserImageFile({ name: 'photo.png', mimeType: 'application/pdf' }), true)
  for (const name of ['photo', 'photo.', 'photo.svg', 'photo.png.txt']) assert.equal(isAskUserImageFile({ name, mimeType: '' }), false)
})

test('RARP only requires a ready file on required upload questions; other forms can be skipped', () => {
  for (const raw of [text, { ...text, type: 'multi_select' }, free, visual]) assert.equal(isAskUserAnswerComplete(normalize(raw), createAskUserAnswer()), true)
  assert.equal(isAskUserAnswerComplete(normalize(upload), createAskUserAnswer()), false)
  assert.equal(isAskUserAnswerComplete(normalize(upload), answer({ files: [{ name: 'photo.png', mimeType: 'image/png' }] })), true)
})

test('KKku.vK single custom text overrides the selected option and escapes Markdown', () => {
  const result = buildAskUserSubmission('source', [normalize({ ...text, question: ' A *question* ' })], [answer({ selectedOptions: ['B'], customText: ' Custom [answer] ' })])
  assert.equal(result.prompt, '**A \\*question\\***\nCustom \\[answer\\]')
  assert.deepEqual(result.messageMetadata, {
    message_submission_source: 'ask_user_input',
    serialization_metadata: { custom_symbol_offsets: [], render_format: 'markdown' },
    ask_user_input_v2_response: { source_message_id: 'source', answers: [{ question_index: 0, selected_visual_asset_ids: [] }] },
  })
})

test('KKku.vK multi custom text accumulates selected options', () => {
  const result = buildAskUserSubmission('source', [normalize({ ...text, type: 'multi_select' })], [answer({ selectedOptions: [' A ', 'B'], customText: 'C' })])
  assert.equal(result.prompt, '**Choose a direction**\nA, B, C')
})

test('KKku.vK visual outputs the chosen label and asset ID independently of custom answer precedence', () => {
  const question = normalize(visual)
  const chosen = answer({ selectedVisualAssetId: 'second' })
  assert.equal(buildAskUserSubmission('source', [question], [chosen]).prompt, '**Choose an image**\nSecond')
  const custom = buildAskUserSubmission('source', [question], [{ ...chosen, customText: 'Custom' }])
  assert.equal(custom.prompt, '**Choose an image**\nCustom')
  assert.deepEqual(custom.messageMetadata.ask_user_input_v2_response.answers, [{ question_index: 0, selected_visual_asset_ids: ['second'] }])
  assert.deepEqual(buildAskUserSubmission('source', [question], [answer({ selectedVisualAssetId: 'missing' })]).messageMetadata.ask_user_input_v2_response.answers[0].selected_visual_asset_ids, [])
})

test('KKku.vK free text includes attachments, uses source image/file labels, and deduplicates attachment IDs', () => {
  const first = { id: 'one', name: 'photo.png', mimeType: 'image/png' }
  const second = { id: 'two', name: 'notes.pdf', mimeType: 'application/pdf' }
  const result = buildAskUserSubmission('source', [normalize(free), normalize(upload)], [answer({ customText: 'details', files: [first, second] }), answer({ files: [first] })])
  assert.equal(result.prompt, '**Add details**\ndetails, Use the attached image: photo\\.png, Use the attached file: notes\\.pdf\n\n**Upload a reference**\nUse the attached image: photo\\.png')
  assert.deepEqual(result.attachments, [first, second])
  const noId = [{ name: 'one.png', mimeType: 'image/png' }, { name: 'two.png', mimeType: 'image/png' }]
  assert.deepEqual(buildAskUserSubmission('source', [normalize(upload)], [answer({ files: noId })]).attachments, [noId[0]])
})

test('KKku.vK retains attachments even when a selection wins prompt precedence', () => {
  const file = { id: 'photo', name: 'photo.png', mimeType: 'image/png' }
  const result = buildAskUserSubmission('source', [normalize(text)], [answer({ selectedOptions: ['B'], files: [file] })])
  assert.equal(result.prompt, '**Choose a direction**\nB')
  assert.deepEqual(result.attachments, [file])
})

test('KKku.vK distinguishes all-empty skip from an unanswered item in a partial submission', () => {
  const questions = normalizeAskUserQuestions([text, free])
  assert.equal(buildAskUserSubmission('source', questions, []).prompt, 'Questions skipped')
  assert.equal(buildAskUserSubmission('source', questions, [createAskUserAnswer(), answer({ customText: 'Details' })]).prompt, '**Choose a direction**\nNo selection\n\n**Add details**\nDetails')
  const first = createAskUserAnswer(), second = createAskUserAnswer()
  first.selectedOptions.push('A')
  assert.deepEqual(second.selectedOptions, [])
})
