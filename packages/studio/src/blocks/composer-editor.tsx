import '../primitives/controls.css'
import { useSteadyText } from '../tokens/locale'
import { forwardRef, useImperativeHandle, useLayoutEffect, useRef } from 'react'
import { Fragment, Schema } from 'prosemirror-model'
import type { Node as ProseMirrorNode, NodeSpec } from 'prosemirror-model'
import { EditorState, Plugin, TextSelection } from 'prosemirror-state'
import type { Command } from 'prosemirror-state'
import { Decoration, DecorationSet, EditorView } from 'prosemirror-view'
import type { EditorProps, NodeViewConstructor } from 'prosemirror-view'
import { baseKeymap, chainCommands, createParagraphNear, exitCode, liftEmptyBlock, newlineInCode, setBlockType, splitBlock } from 'prosemirror-commands'
import { history, redo, undo } from 'prosemirror-history'
import { inputRules, textblockTypeInputRule, wrappingInputRule } from 'prosemirror-inputrules'
import { keymap } from 'prosemirror-keymap'
import { liftListItem, sinkListItem, splitListItem, wrapInList } from 'prosemirror-schema-list'
import { isComposerImeEvent, resolveComposerSubmission } from '../tokens/keyboard'
import type { ComposerMode, ComposerSubmission, ComposerSubmitKey } from '../tokens/keyboard'

/** Adapter JSON follows ProseMirror's document format; it is not a Codex host payload. */
export type ComposerNodeJSON = { type: string; attrs?: Record<string, unknown>; content?: ComposerNodeJSON[]; text?: string; marks?: { type: string; attrs?: Record<string, unknown> }[] }
export type ComposerDocumentJSON = ComposerNodeJSON & { type: 'doc' }
export type ComposerMention = { id: string; label: string; kind?: string; href?: string | null; data?: Record<string, unknown> | null }
export type ComposerSelection = { from: number; to: number; anchor: number; head: number }
export type ComposerMentionQuery = { query: string; from: number; to: number; rect: { left: number; right: number; top: number; bottom: number } }
export type SteadyComposerEditorHandle = {
  readonly view: EditorView | null
  focus: () => void
  getText: () => string
  getDocument: () => ComposerDocumentJSON
  getSelection: () => ComposerSelection
  /** Absolute ProseMirror positions; paragraph text starts at position 1. */
  setSelection: (selection: { from: number; to?: number }) => void
  /** UTF-16 offsets into getText(); an inline atom's interior clamps to its boundary. */
  setTextSelection: (from: number, to?: number) => void
  setDocument: (document: ComposerDocumentJSON) => void
  insertMention: (mention: ComposerMention, range?: { from: number; to: number }) => void
  setBlock: (kind: 'paragraph' | 'code_block') => boolean
  wrapList: (kind: 'bullet' | 'ordered') => boolean
  undo: () => boolean
  redo: () => boolean
}

const paragraph: NodeSpec = { content: 'inline*', group: 'block', parseDOM: [{ tag: 'p' }], toDOM: () => ['p', { dir: 'auto' }, 0] }
const regularListItem: NodeSpec = { content: 'paragraph block*', defining: true, parseDOM: [{ tag: 'li:not([data-checked])' }], toDOM: () => ['li', 0] }

/**
 * Original primitives: paragraph/code_block DOM from 907538's composer schema;
 * regular_list_item/task_list_item names and key ordering from 579325.
 * Lists and generic mentions are a documented host adapter, not the unknown
 * complete Codex extension/plugin set. A host may supply its own PM schema.
 */
export const composerSchema = new Schema({
  nodes: {
    doc: { content: 'block+' }, paragraph,
    code_block: {
      attrs: { autoDetectLanguage: { default: true }, language: { default: null } },
      code: true, content: 'text*', defining: true, group: 'block', marks: '',
      parseDOM: [{ tag: 'pre', preserveWhitespace: 'full', getAttrs: element => {
        const code = element.querySelector(':scope > code')
        return code ? { autoDetectLanguage: !code.getAttribute('data-language'), language: code.getAttribute('data-language') } : false
      } }],
      toDOM: node => ['pre', { 'data-composer-code-block': '', dir: 'ltr' }, ['code', { class: 'hljs', spellcheck: 'false', ...(node.attrs.language ? { 'data-language': node.attrs.language } : {}) }, 0]],
    },
    list: { content: '(regular_list_item | task_list_item)+', group: 'block', parseDOM: [{ tag: 'ul' }], toDOM: () => ['ul', 0] },
    ordered_list: { attrs: { startingNumber: { default: 1 } }, content: '(regular_list_item | task_list_item)+', group: 'block', parseDOM: [{ tag: 'ol', getAttrs: node => ({ startingNumber: Number(node.getAttribute('start') || 1) }) }], toDOM: node => ['ol', { start: node.attrs.startingNumber }, 0] },
    regular_list_item: regularListItem,
    task_list_item: { ...regularListItem, attrs: { checked: { default: false } }, parseDOM: [{ tag: 'li[data-checked]', getAttrs: node => ({ checked: node.getAttribute('data-checked') === 'true' }) }],
      toDOM: node => ['li', { 'data-checked': String(node.attrs.checked), 'data-composer-task-item': '' }, ['input', { type: 'checkbox', checked: node.attrs.checked ? '' : null, contenteditable: 'false', 'aria-label': '完成任务' }], ['div', 0]],
    },
    text: { group: 'inline' },
    hard_break: { inline: true, group: 'inline', selectable: false, parseDOM: [{ tag: 'br' }], toDOM: () => ['br'], leafText: () => '\n' },
    mention: {
      inline: true, group: 'inline', atom: true, selectable: true,
      attrs: { id: {}, label: {}, kind: { default: 'resource' }, href: { default: null }, data: { default: null } },
      parseDOM: [{ tag: 'span[data-mention-id]', getAttrs: node => ({ id: node.getAttribute('data-mention-id'), label: node.textContent || '', kind: node.getAttribute('data-mention-kind') || 'resource', href: node.getAttribute('data-mention-href') }) }],
      toDOM: node => ['span', { class: 'cx-composer-mention', 'data-mention-id': node.attrs.id, 'data-mention-kind': node.attrs.kind, 'data-mention-href': node.attrs.href, contenteditable: 'false' }, node.attrs.label],
      leafText: node => node.attrs.label,
    },
  },
  marks: { link: { attrs: { href: {}, title: { default: null } }, inclusive: false, parseDOM: [{ tag: 'a[href]', getAttrs: node => ({ href: node.getAttribute('href'), title: node.getAttribute('title') }) }], toDOM: mark => ['a', { href: mark.attrs.href, title: mark.attrs.title }, 0] } },
})

function textAndPositions(doc: ProseMirrorNode) {
  let text = ''; const positions: number[] = []; let seenBlock = false, lastPosition = 1
  const append = (value: string, from: number, atom = false) => {
    for (let index = 0; index < value.length; index++) { positions.push(atom ? from : from + index); text += value[index] }
    lastPosition = from + (atom ? 1 : value.length)
  }
  doc.descendants((node, position) => {
    if (node.isTextblock) { if (seenBlock) append('\n', lastPosition); seenBlock = true; lastPosition = position + 1 }
    if (node.isText) append(node.text || '', position)
    else if (node.isLeaf && node.isInline) append(node.type.spec.leafText?.(node) || '', position, true)
  })
  positions.push(lastPosition)
  return { text, positions }
}
export function composerDocumentText(doc: ProseMirrorNode) { return textAndPositions(doc).text }
export function composerDocumentFromText(text: string, schema = composerSchema) {
  return schema.nodes.doc.create(null, text.replace(/\r\n?/g, '\n').split('\n').map(line => schema.nodes.paragraph.create(null, line ? schema.text(line) : null)))
}
function selectionJSON(state: EditorState): ComposerSelection { const { from, to, anchor, head } = state.selection; return { from, to, anchor, head } }
function listItemAtSelection(state: EditorState) {
  for (let depth = state.selection.$from.depth; depth > 0; depth--) {
    const node = state.selection.$from.node(depth)
    if (node.type.name === 'regular_list_item' || node.type.name === 'task_list_item') return node.type
  }
  return null
}
const paragraphBreak = chainCommands(createParagraphNear, liftEmptyBlock, splitBlock)
function richBreak(view: EditorView) {
  const item = listItemAtSelection(view.state)
  return (item ? chainCommands(newlineInCode, splitListItem(item, item.name === 'task_list_item' ? { checked: false } : undefined), paragraphBreak) : chainCommands(newlineInCode, paragraphBreak))(view.state, view.dispatch, view)
}
function documentHasMultipleLines(doc: ProseMirrorNode) {
  if (doc.childCount > 1) return true
  let hardBreak = false
  doc.descendants(node => { if (node.type.name === 'hard_break') hardBreak = true; return !hardBreak })
  return hardBreak
}

export type SteadyComposerEditorProps = {
  value: string
  onChange: (value: string) => void
  document?: ComposerDocumentJSON
  onDocumentChange?: (document: ComposerDocumentJSON, selection: ComposerSelection) => void
  onSelectionChange?: (selection: ComposerSelection) => void
  onCompositionStateChange?: (composing: boolean) => void
  onSubmit: (submission: ComposerSubmission) => void
  submitKey?: ComposerSubmitKey
  mode?: ComposerMode
  onModeChange?: (mode: ComposerMode) => void
  placeholder?: string
  disabled?: boolean
  schema?: Schema
  plugins?: readonly Plugin[]
  nodeViews?: Record<string, NodeViewConstructor>
  onMentionQuery?: (query: ComposerMentionQuery | null) => void
  mentionMenu?: { active: boolean; onKeyDown?: (event: KeyboardEvent, view: EditorView) => boolean }
  /** A host can consume a key or request a newline without a submit. */
  onEditorKeyDown?: (event: KeyboardEvent, view: EditorView) => 'handled' | 'newline' | void
  handlePaste?: EditorProps['handlePaste']
}

export const SteadyComposerEditor = forwardRef<SteadyComposerEditorHandle, SteadyComposerEditorProps>(function SteadyComposerEditor(props, ref) {
  const translate = useSteadyText()
  const mount = useRef<HTMLDivElement>(null), viewRef = useRef<EditorView | null>(null), latest = useRef(props)
  const composing = useRef(false), lastQuery = useRef(''), basePlugins = useRef<Plugin[]>([])
  const pendingControlled = useRef<ProseMirrorNode | null>(null)
  latest.current = props
  const schema = props.schema || composerSchema
  const labels = useRef({ task: '', description: '' })
  labels.current = { task: translate('Complete task', '完成任务'), description: translate('Task description', '任务内容') }
  function labelTasks(view: EditorView) {
    if (schema !== composerSchema || latest.current.nodeViews?.task_list_item) return
    for (const box of view.dom.querySelectorAll('[data-composer-task-item] > input[type="checkbox"]')) {
      const label = labels.current.task
      if (box.getAttribute('aria-label') !== label) box.setAttribute('aria-label', label)
    }
  }
  const replaceDocument = (doc: ProseMirrorNode) => {
    const view = viewRef.current
    if (!view || view.state.doc.eq(doc)) return
    const transaction = view.state.tr.replaceWith(0, view.state.doc.content.size, doc.content).setMeta('addToHistory', false)
    transaction.setSelection(TextSelection.near(transaction.doc.resolve(Math.min(view.state.selection.from, transaction.doc.content.size))))
    view.dispatch(transaction)
  }
  useImperativeHandle(ref, () => ({
    get view() { return viewRef.current }, focus: () => viewRef.current?.focus(),
    getText: () => viewRef.current ? composerDocumentText(viewRef.current.state.doc) : props.value,
    getDocument: () => (viewRef.current?.state.doc || composerDocumentFromText(props.value, schema)).toJSON() as ComposerDocumentJSON,
    getSelection: () => viewRef.current ? selectionJSON(viewRef.current.state) : { from: 1, to: 1, anchor: 1, head: 1 },
    setSelection: ({ from, to = from }) => { const view = viewRef.current; if (view) view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, from, to))) },
    setTextSelection: (from, to = from) => {
      const view = viewRef.current; if (!view) return
      const { positions } = textAndPositions(view.state.doc)
      const at = (offset: number) => positions[Math.max(0, Math.min(Math.trunc(offset), positions.length - 1))]
      view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, at(from), at(to))))
    },
    setDocument: document => replaceDocument(schema.nodeFromJSON(document)),
    insertMention: (mention, range) => {
      const view = viewRef.current; if (!view) return
      const type = schema.nodes.mention
      if (!type) throw new Error('The host schema must expose a mention node for insertMention')
      const { from, to } = range || view.state.selection
      const node = type.create(mention)
      const tr = view.state.tr.replaceWith(from, to, Fragment.fromArray([node, schema.text(' ')]))
      view.dispatch(tr.setSelection(TextSelection.create(tr.doc, from + node.nodeSize + 1)).scrollIntoView()); view.focus()
    },
    setBlock: kind => { const view = viewRef.current, type = schema.nodes[kind]; return !!view && !!type && setBlockType(type)(view.state, view.dispatch, view) },
    wrapList: kind => { const view = viewRef.current, type = schema.nodes[kind === 'ordered' ? 'ordered_list' : 'list']; return !!view && !!type && wrapInList(type)(view.state, view.dispatch, view) },
    undo: () => { const view = viewRef.current; return !!view && undo(view.state, view.dispatch, view) },
    redo: () => { const view = viewRef.current; return !!view && redo(view.state, view.dispatch, view) },
  }), [schema])

  useLayoutEffect(() => {
    if (!mount.current) return
    const notifyQuery = (view: EditorView) => {
      if (!latest.current.onMentionQuery) return
      const { $from, empty } = view.state.selection
      const match = empty && !$from.parent.type.spec.code ? /(?:^|\s)@([^\s@]*)$/.exec($from.parent.textBetween(0, $from.parentOffset, '\n', '\ufffc')) : null
      const query = match ? { query: match[1], from: $from.pos - match[1].length - 1, to: $from.pos, rect: view.coordsAtPos($from.pos) } : null
      const key = JSON.stringify(query)
      if (key !== lastQuery.current) { lastQuery.current = key; latest.current.onMentionQuery(query) }
    }
    const placeholder = new Plugin({ props: { decorations(state) {
      if (state.doc.childCount !== 1 || state.doc.firstChild?.type !== schema.nodes.paragraph || state.doc.firstChild.content.size !== 0) return null
      return DecorationSet.create(state.doc, [Decoration.node(0, state.doc.firstChild.nodeSize, { 'data-placeholder': latest.current.placeholder || '' })])
    } } })
    const bindings: Record<string, Command> = { ...baseKeymap, 'Mod-z': undo, 'Mod-y': redo, 'Mod-Shift-z': redo, 'Mod-ArrowDown': exitCode }
    const rules = [
      ...(schema.nodes.list ? [wrappingInputRule(/^\s*([-+*])\s$/, schema.nodes.list)] : []),
      ...(schema.nodes.ordered_list ? [wrappingInputRule(/^(\d+)\.\s$/, schema.nodes.ordered_list, match => ({ startingNumber: Number(match[1]) }))] : []),
      ...(schema.nodes.code_block ? [textblockTypeInputRule(/^```([\w-]+)?\s$/, schema.nodes.code_block, match => ({ language: match[1] || null, autoDetectLanguage: !match[1] }))] : []),
    ]
    basePlugins.current = [placeholder, inputRules({ rules }), history(), keymap(bindings)]
    const view = new EditorView(mount.current, {
      state: EditorState.create({ schema, doc: latest.current.document ? schema.nodeFromJSON(latest.current.document) : composerDocumentFromText(latest.current.value, schema), plugins: [...(latest.current.plugins || []), ...basePlugins.current] }),
      attributes: () => ({ role: 'textbox', 'aria-label': labels.current.description, 'aria-multiline': 'true', 'aria-disabled': String(!!latest.current.disabled), dir: 'auto', spellcheck: 'true', tabindex: latest.current.disabled ? '-1' : '0' }),
      editable: () => !latest.current.disabled, nodeViews: latest.current.nodeViews,
      handlePaste: (view, event, slice) => latest.current.handlePaste?.(view, event, slice) || false,
      handleDOMEvents: {
        // Returning false from handleKeyDown lets PM's base keymap run next.
        // Consume its dispatch during IME, while preserving native composition commit.
        keydown: (view, event) => isComposerImeEvent(event, composing.current || view.composing),
        compositionstart: () => { composing.current = true; latest.current.onCompositionStateChange?.(true); return false },
        compositionend: () => {
          composing.current = false; latest.current.onCompositionStateChange?.(false)
          // PM ends its composition after this handler returns. Defer an external
          // controlled replacement until that transaction boundary has finished.
          queueMicrotask(() => { const pending = pendingControlled.current; pendingControlled.current = null; if (pending && viewRef.current) replaceDocument(pending) })
          return false
        },
        blur: () => { composing.current = false; latest.current.onCompositionStateChange?.(false); return false },
      },
      handleClickOn: (view, _position, node, nodePos, event) => {
        if (node.type.name !== 'task_list_item' || !(event.target instanceof HTMLInputElement) || event.target.type !== 'checkbox') return false
        view.dispatch(view.state.tr.setNodeMarkup(nodePos, undefined, { ...node.attrs, checked: !node.attrs.checked })); return true
      },
      handleKeyDown: (view, event) => {
        const current = latest.current
        if (event.defaultPrevented || isComposerImeEvent(event, composing.current || view.composing)) return false
        if (current.mentionMenu?.active && ['Enter', 'Tab', 'Escape', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
          current.mentionMenu.onKeyDown?.(event, view); event.preventDefault(); return true
        }
        const host = current.onEditorKeyDown?.(event, view)
        if (host === 'handled') { event.preventDefault(); return true }
        if (current.mode === 'plan' && event.key === 'Backspace' && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey && view.state.selection.empty && view.state.selection.from === 1 && current.onModeChange) {
          current.onModeChange('default'); event.preventDefault(); return true
        }
        const item = listItemAtSelection(view.state)
        if (event.key === 'Tab' && item && !event.metaKey && !event.ctrlKey && !event.altKey) {
          (event.shiftKey ? liftListItem(item) : sinkListItem(item))(view.state, view.dispatch, view); event.preventDefault(); return true
        }
        if (event.key !== 'Enter' || event.repeat) return false
        const policy = current.submitKey || 'enter', code = view.state.selection.$from.parent.type.spec.code === true
        const multiline = documentHasMultipleLines(view.state.doc)
        const coarse = !navigator.platform.startsWith('Win') && matchMedia('(pointer: coarse)').matches
        const unmodified = !event.metaKey && !event.ctrlKey
        const forceNewline = host === 'newline' || event.altKey || (unmodified && (event.shiftKey || coarse || policy === 'cmdAlways' || (policy === 'cmdIfMultiline' && (code || multiline))))
        const submission = forceNewline ? null : resolveComposerSubmission(event, policy, multiline ? '\n' : '')
        if (submission) { event.preventDefault(); current.onSubmit(submission); return true }
        if (unmodified || host === 'newline') {
          event.preventDefault()
          const useParagraphForShift = event.shiftKey && !code && (!item || (item.name !== 'task_list_item' && policy !== 'enter' && (policy !== 'cmdIfMultiline' || multiline) && (view.state.selection.$from.parentOffset !== 0 || view.state.selection.$from.index(-1) !== 0)))
          if (useParagraphForShift) paragraphBreak(view.state, view.dispatch, view); else richBreak(view)
          return true
        }
        return false
      },
      dispatchTransaction: transaction => {
        const next = view.state.applyTransaction(transaction), previous = view.state
        view.updateState(next.state)
        if (next.transactions.some(item => item.docChanged)) {
          labelTasks(view)
          latest.current.onChange(composerDocumentText(next.state.doc))
          latest.current.onDocumentChange?.(next.state.doc.toJSON() as ComposerDocumentJSON, selectionJSON(next.state))
        }
        if (!previous.selection.eq(next.state.selection)) latest.current.onSelectionChange?.(selectionJSON(next.state))
        notifyQuery(view)
      },
    })
    viewRef.current = view
    return () => {
      if (viewRef.current === view) viewRef.current = null
      composing.current = false
      pendingControlled.current = null
      lastQuery.current = ''
      view.destroy()
    }
  }, [schema])

  // Refresh editor accessibility labels without discarding the selection or undo history.
  useLayoutEffect(() => {
    const view = viewRef.current
    if (!view) return
    view.setProps({})
    labelTasks(view)
  }, [schema, translate])

  useLayoutEffect(() => {
    const view = viewRef.current; if (!view) return
    const next = props.document ? schema.nodeFromJSON(props.document) : composerDocumentText(view.state.doc) !== props.value ? composerDocumentFromText(props.value, schema) : null
    if (composing.current || view.composing) { if (next && !view.state.doc.eq(next)) pendingControlled.current = next; return }
    if (next) replaceDocument(next)
    view.setProps({ nodeViews: props.nodeViews })
  }, [props.value, props.document, props.disabled, props.placeholder, props.nodeViews, schema])
  useLayoutEffect(() => { const view = viewRef.current; if (view) view.updateState(view.state.reconfigure({ plugins: [...(props.plugins || []), ...basePlugins.current] })) }, [props.plugins])
  return <div ref={mount} className="cx-composer-rich-input" />
})
