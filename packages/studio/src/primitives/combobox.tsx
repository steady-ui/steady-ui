import { message } from '../tokens/control-messages'
import { useSteadyConfig } from '../tokens/provider'
import { useContext, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Button, ComboBox as AriaCombobox, ComboBoxStateContext, Group, Input, Label, ListBox, ListBoxItem, Popover } from 'react-aria-components'
import { Check, ChevronDown, X } from 'lucide-react'
import type { Choice } from './forms'
import { Pill } from './compact-controls'
import { useSteadyPortalTheme } from '../tokens/theme'
import './combobox.css'

type ChoiceFieldProps = {
  label: string
  options: readonly Choice[]
  placeholder?: string
  disabled?: boolean
  hideLabel?: boolean
}

export type ComboboxProps = ChoiceFieldProps & {
  value?: string | null
  defaultValue?: string | null
  onChange?: (value: string | null) => void
}

export type MultiSelectProps = ChoiceFieldProps & {
  value?: readonly string[]
  defaultValue?: readonly string[]
  onChange?: (values: string[]) => void
}

export type AutocompleteOption = { value: string; label?: string; disabled?: boolean }
export type AutocompleteProps = Omit<ChoiceFieldProps, 'options'> & {
  options: readonly (string | AutocompleteOption)[]
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  hideLabel?: boolean
  name?: string
}

function Choices({ container, matchValue }: { container?: Element; matchValue?: boolean }) {
  const { messages: t, portalContainer } = useSteadyConfig()
  const theme = useSteadyPortalTheme()
  return <Popover {...theme} className={theme.className + ' cx-combo-popover'} offset={4} UNSTABLE_portalContainer={container ?? portalContainer ?? undefined}>
    <ListBox<Choice> className="cx-combo-list" renderEmptyState={() => <span role="status">{t.noOptions}</span>}>
      {item => <ListBoxItem id={item.value} textValue={matchValue ? item.label + ' ' + item.value : item.label}
        aria-label={matchValue ? item.label : undefined} className="cx-combo-option">
        {({ isSelected }) => <>{item.label}{isSelected && <Check size={15} aria-hidden />}</>}
      </ListBoxItem>}
    </ListBox>
  </Popover>
}

type FieldsProps = ChoiceFieldProps & {
  search: string
  clearSearch: () => void
  selected?: readonly string[]
  remove?: (key: string) => void
}

function Fields({ label, options, placeholder, disabled, hideLabel, search, clearSearch, selected, remove }: FieldsProps) {
  const { messages: t } = useSteadyConfig()
  const input = useRef<HTMLInputElement>(null)
  return <>
    <Label className={hideLabel ? 'cx-combo-label cx-visually-hidden' : 'cx-combo-label'}>{label}</Label>
    <Group className="cx-combo-field">
      {selected?.map(key => {
        const option = options.find(item => item.value === key)
        const name = option?.label ?? key
        return <Pill key={key} className="cx-combo-chip" disabled={disabled || option?.disabled}
          onRemove={() => { remove?.(key); input.current?.focus() }}>{name}</Pill>
      })}
      <Input ref={input} placeholder={placeholder ?? (selected?.length ? '' : t.searchOptions)} className="cx-combo-input" />
      {search && <button className="cx-combo-clear" type="button" aria-label={t.clear} disabled={disabled}
        onMouseDown={event => event.preventDefault()}
        onClick={() => { clearSearch(); input.current?.focus() }}><X size={14} aria-hidden /></button>}
      <Button className="cx-combo-trigger" aria-label={message(t.expandOptions, { name: label })}><ChevronDown size={15} aria-hidden /></Button>
    </Group>
    <Choices />
  </>
}

export function Combobox({ value, defaultValue = null, onChange, ...field }: ComboboxProps) {
  const [local, setLocal] = useState(defaultValue)
  const [query, setQuery] = useState<string | null>(null)
  const selected = value === undefined ? local : value
  const selectedLabel = field.options.find(item => item.value === selected)?.label ?? ''
  return <AriaCombobox<Choice> className="cx-combo" data-hide-label={field.hideLabel || undefined} defaultItems={field.options} isDisabled={field.disabled}
    disabledKeys={field.options.filter(item => item.disabled).map(item => item.value)}
    menuTrigger="focus" allowsEmptyCollection value={selected} inputValue={query ?? selectedLabel}
    onInputChange={setQuery} onOpenChange={open => { if (!open) setQuery(null) }}
    onChange={key => {
      const next = key === null ? null : String(key)
      if (value === undefined) setLocal(next)
      setQuery(null)
      if (next !== selected) onChange?.(next)
    }}>
    <Fields {...field} search={query ?? ''} clearSearch={() => setQuery('')} />
  </AriaCombobox>
}

export function MultiSelect({ value, defaultValue = [], onChange, ...field }: MultiSelectProps) {
  const [local, setLocal] = useState(defaultValue)
  const [query, setQuery] = useState('')
  const selected = value ?? local
  function change(next: string[]) {
    if (next.length === selected.length && next.every((key, i) => key === selected[i])) return
    if (value === undefined) setLocal(next)
    onChange?.(next)
  }
  return <AriaCombobox<Choice, 'multiple'> selectionMode="multiple" className="cx-combo" data-hide-label={field.hideLabel || undefined}
    defaultItems={field.options} isDisabled={field.disabled}
    disabledKeys={field.options.filter(item => item.disabled).map(item => item.value)}
    menuTrigger="focus" allowsEmptyCollection value={selected} onChange={keys => change(keys.map(String))}
    inputValue={query} onInputChange={setQuery} onOpenChange={open => { if (!open) setQuery('') }}>
    <Fields {...field} search={query} clearSearch={() => setQuery('')}
      selected={selected} remove={key => change(selected.filter(item => item !== key))} />
  </AriaCombobox>
}

function AutocompleteFields({ label, placeholder, search, clearSearch, disabled, hideLabel, tags, removeTag, addTags }: Pick<ChoiceFieldProps, 'label' | 'placeholder' | 'disabled'> & {
  search: string
  clearSearch: () => void
  hideLabel?: boolean
  tags?: readonly string[]
  removeTag?: (tag: string) => void
  addTags?: (text: string) => void
}) {
  const { messages: t } = useSteadyConfig()
  const state = useContext(ComboBoxStateContext)
  const input = useRef<HTMLInputElement>(null)
  const [container, setContainer] = useState<Element>()
  useEffect(() => {
    // Keep the list inside a modal's focus and dismissal boundary.
    setContainer(input.current?.closest('[role="dialog"][aria-modal="true"]') ?? undefined)
  }, [])
  function keyDown(event: KeyboardEvent<HTMLInputElement>) {
    if ((['Enter', 'Escape', 'ArrowDown', 'ArrowUp'].includes(event.key) || (addTags && event.key === 'Backspace')) &&
      (event.nativeEvent.isComposing || event.keyCode === 229 || event.currentTarget.hasAttribute('data-cx-composing'))) {
      // Leave the native key action to the input method.
      event.stopPropagation()
      return
    }
    if (addTags && event.key === 'Enter' && search.trim() && (!state?.isOpen || state.selectionManager.focusedKey == null)) {
      event.preventDefault()
      event.stopPropagation()
      state?.close()
      addTags(search)
      return
    }
    if (event.key === 'Backspace' && !search && tags?.length) {
      removeTag?.(tags[tags.length - 1])
    }
    if (!state?.isOpen || (event.key !== 'Escape' && event.key !== 'Tab')) return
    state.revert()
    event.stopPropagation()
    if (event.key === 'Escape') event.preventDefault()
  }
  return <>
    {!hideLabel && <Label className="cx-combo-label">{label}</Label>}
    <Group className="cx-combo-field">
      {tags?.map(tag => <Pill key={tag} className="cx-combo-chip" disabled={disabled}
        onRemove={() => { removeTag?.(tag); input.current?.focus() }}>{tag}</Pill>)}
      <Input ref={input} placeholder={placeholder} className="cx-combo-input"
        onKeyDownCapture={keyDown}
        onPaste={event => {
          const pasted = event.clipboardData?.getData('text')
          if (addTags && pasted && tagSeparator.test(pasted)) {
            const { value, selectionStart, selectionEnd } = event.currentTarget
            event.preventDefault()
            state?.close()
            addTags(value.slice(0, selectionStart ?? 0) + pasted + value.slice(selectionEnd ?? value.length))
          }
        }}
        onCompositionStart={event => event.currentTarget.setAttribute('data-cx-composing', '')}
        onCompositionEnd={event => event.currentTarget.removeAttribute('data-cx-composing')}
        onBlur={event => event.currentTarget.removeAttribute('data-cx-composing')} />
      {search && <button className="cx-combo-clear" type="button" aria-label={t.clear} disabled={disabled}
        onMouseDown={event => event.preventDefault()}
        onClick={() => { state?.revert(); clearSearch(); input.current?.focus() }}><X size={14} aria-hidden /></button>}
    </Group>
    <Choices container={container} matchValue />
  </>
}

export function Autocomplete({ options, value, defaultValue = '', onChange, name, ...field }: AutocompleteProps) {
  const [local, setLocal] = useState(defaultValue)
  const [selection, setSelection] = useState<string | null>(null)
  const text = value ?? local
  const selected = selection === text ? selection : null
  const choices = new Map<string, Choice>()
  for (const item of options) {
    const option = typeof item === 'string' ? { value: item, label: item } : { ...item, label: item.label ?? item.value }
    if (!choices.has(option.value)) choices.set(option.value, option)
  }
  const items = [...choices.values()]
  function change(next: string) {
    if (value === undefined) setLocal(next)
    if (next !== text) onChange?.(next)
  }
  function edit(next: string) {
    setSelection(null)
    change(next)
  }
  return <AriaCombobox<Choice> className="cx-combo cx-autocomplete" name={name} allowsCustomValue
    aria-label={field.hideLabel ? field.label : undefined}
    defaultItems={items} defaultFilter={(candidate, input) => {
      const query = input.trim().toLowerCase()
      return !!query && candidate.toLowerCase().includes(query)
    }}
    value={selected} inputValue={text} onInputChange={edit} menuTrigger={selected === null ? 'input' : 'manual'}
    isDisabled={field.disabled} disabledKeys={items.filter(item => item.disabled).map(item => item.value)}
    onChange={key => {
      const next = key === null ? null : String(key)
      setSelection(next)
      if (next !== null) change(next)
    }}>
    <AutocompleteFields {...field} search={text} clearSearch={() => edit('')} />
  </AriaCombobox>
}

const tagSeparator = /[,，、;；\r\n\t]+/
const tagKey = (tag: string) => tag.trim().normalize('NFC').toLowerCase()

export type TagsInputProps = Omit<ChoiceFieldProps, 'options'> & {
  suggestions?: readonly string[]
  value?: readonly string[]
  defaultValue?: readonly string[]
  onChange?: (tags: string[]) => void
}

export function TagsInput({ suggestions = [], value, defaultValue = [], onChange, ...field }: TagsInputProps) {
  const [local, setLocal] = useState(defaultValue)
  const [text, setText] = useState('')
  const tags = value ?? local
  const taken = new Set(tags.map(tagKey))
  const choices = new Map<string, Choice>()
  for (const input of suggestions) {
    const label = input.trim()
    const key = tagKey(label)
    if (key && !taken.has(key) && !choices.has(key)) choices.set(key, { value: label, label })
  }
  function change(next: string[]) {
    if (value === undefined) setLocal(next)
    onChange?.(next)
  }
  function addTags(raw: string) {
    const additions: string[] = []
    for (const part of raw.split(tagSeparator)) {
      const tag = part.trim()
      const key = tagKey(tag)
      if (!key || taken.has(key)) continue
      taken.add(key)
      additions.push(tag)
    }
    if (additions.length) change([...tags, ...additions])
    setText('')
  }
  return <AriaCombobox<Choice> className="cx-combo cx-autocomplete" allowsCustomValue
    defaultItems={[...choices.values()]} defaultFilter={(candidate, query) => !!tagKey(query) && tagKey(candidate).includes(tagKey(query))}
    value={null} inputValue={text} onInputChange={setText} menuTrigger="input" isDisabled={field.disabled}
    onChange={key => { if (key !== null) addTags(String(key)) }}>
    <AutocompleteFields {...field} search={text} clearSearch={() => setText('')} tags={tags}
      addTags={addTags} removeTag={tag => change(tags.filter(item => item !== tag))} />
  </AriaCombobox>
}

export { Autocomplete as SteadyAutocomplete, Combobox as SteadyCombobox, MultiSelect as SteadyMultiSelect, TagsInput as SteadyTagsInput }
