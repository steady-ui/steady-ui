import { useSteadyText } from '../tokens/locale'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Check, ChevronDown, ChevronRight, RotateCcw, Zap } from 'lucide-react'
import { Button, Dialog, DialogTrigger, Menu, MenuItem, Popover } from 'react-aria-components'
import { useSteadyPortalTheme } from '../tokens/theme'
import '../tokens/tokens.css'
import './model-picker.css'

export type SteadyEffort = { id: string; label: string }
export type ComposerModel = {
  id: string
  label: string
  detail?: string
  efforts?: readonly SteadyEffort[]
  defaultEffort?: string
}
export type SteadyEffortControl = { value?: string; onChange: (id: string) => void }

type Props = {
  model: string
  models: readonly ComposerModel[]
  onModelChange: (id: string) => void
  effort?: SteadyEffortControl
}

/** Model-only when effort is omitted; otherwise the trigger opens the effort panel first. */
export function SteadyModelSelect({ model, models, onModelChange, effort }: Props) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const portalTheme = useSteadyPortalTheme()
  const [open, setOpen] = useState(false)
  const [expandedSide, setExpandedSide] = useState<'top' | 'bottom' | null>(null)
  const popover = useRef<HTMLElement>(null)
  const modelLink = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const modelsId = useId()
  const selected = models.find(({ id }) => id === model)
  const levels = selected?.efforts ?? []
  const defaultIndex = Math.max(0, levels.findIndex(({ id }) => id === selected?.defaultEffort))
  const matchedIndex = levels.findIndex(({ id }) => id === effort?.value)
  const index = matchedIndex < 0 ? defaultIndex : matchedIndex
  const level = effort ? levels[index] : undefined
  const showModels = expandedSide !== null
  const hasSlider = Boolean(level) && levels.length > 1
  const title = !level || showModels ? translate('Select model', '选择模型') : translate('Select reasoning effort', '选择推理强度')

  useLayoutEffect(() => {
    if (!showModels) {
      modelLink.current?.focus({ preventScroll: true })
      return
    }
    const list = menu.current
    if (!list) return
    const option = list.querySelector<HTMLElement>('[aria-checked="true"]') ?? list.querySelector<HTMLElement>('[role="menuitemradio"]')
    if (!option) return
    option.focus({ preventScroll: true })
    const previous = option.previousElementSibling as HTMLElement | null
    list.scrollTop = previous?.offsetTop ?? option.offsetTop
  }, [showModels])

  function selectModel(id: string) {
    const next = models.find((item) => item.id === id)
    if (!next) return
    if (id !== model) onModelChange(id)
    if (effort && next.efforts?.length) {
      const nextLevel = next.efforts.find((item) => item.id === level?.id)
        ?? next.efforts.find((item) => item.id === next.defaultEffort) ?? next.efforts[0]
      if (nextLevel.id !== effort.value) effort.onChange(nextLevel.id)
      setExpandedSide(null)
    } else {
      setExpandedSide(null)
      setOpen(false)
    }
  }

  const modelList = <div className="cx-model-section">
    <h3 className="cx-model-heading">{translate('Select model', '选择模型')}</h3>
    <Menu ref={menu} aria-label={translate('Model', "模型")} className="cx-model-list" selectionMode="single"
      selectedKeys={[model]} autoFocus={level ? false : 'first'} shouldCloseOnSelect={false} onAction={(key) => selectModel(String(key))}>
      {models.map((item) => <MenuItem key={item.id} id={item.id} textValue={item.label} className="cx-model-option">
        <span>{item.label}{item.detail && <small>{item.detail}</small>}</span>
        {model === item.id && <Check aria-hidden />}
      </MenuItem>)}
    </Menu>
  </div>

  return <div className="cx-model">
    <DialogTrigger isOpen={open} onOpenChange={(next) => { setOpen(next); setExpandedSide(null) }}>
      <Button className="cx-model-trigger" isDisabled={!models.length}
        data-effort={Boolean(level) || undefined} aria-label={level ? (isEnglish ? `Model and reasoning effort: ${selected?.label}, ${level.label}` : `模型和推理强度：${selected?.label}，${level.label}`) : (isEnglish ? `Select model: ${selected?.label ?? ''}` : `选择模型：${selected?.label ?? ''}`)}>
        {open && level && !showModels ? <span className="cx-model-muted">{translate('Select reasoning effort', '选择推理强度')}</span> : <span>
          {selected?.label ?? translate('Select model', '选择模型')}{level && <> <span className="cx-model-muted">{level.label}</span></>}
        </span>}
        <ChevronDown aria-hidden />
      </Button>
      <Popover {...portalTheme} ref={popover} className={`${portalTheme.className} cx-model-popover`} placement={expandedSide === 'bottom' ? 'bottom end' : 'top end'}
        shouldFlip={!showModels} crossOffset={56} offset={4} containerPadding={8} maxHeight={321}>
        <Dialog aria-label={title} className="cx-model-dialog">
          {!level ? modelList : <div className="cx-model-body" data-show-models={showModels || undefined} onKeyDownCapture={(event) => {
            if (!showModels || event.key !== 'Escape' || event.nativeEvent.isComposing) return
            event.stopPropagation()
            setExpandedSide(null)
          }}>
            <div className="cx-model-disclosure" id={modelsId} inert={!showModels} data-expanded={showModels || undefined}>
              {modelList}
            </div>
            <div className="cx-effort-section" inert={showModels}>
              <header className="cx-effort-heading">
                <Zap className="cx-effort-zap" aria-hidden />
                <div className="cx-effort-current">
                  <strong>{level.label}</strong>
                  <Button ref={modelLink} autoFocus className="cx-effort-model-link" aria-expanded={showModels} aria-controls={modelsId}
                    onPress={() => setExpandedSide(popover.current?.dataset.placement === 'bottom' ? 'bottom' : 'top')}
                    aria-label={(isEnglish ? `Select model: ${selected?.label}` : `选择模型：${selected?.label}`)}>
                    {selected?.label}<ChevronRight aria-hidden />
                  </Button>
                </div>
                <button type="button" className="cx-effort-reset" aria-label={translate('Reset reasoning effort', "恢复默认推理强度")} title={translate('Reset reasoning effort', "恢复默认推理强度")}
                  onClick={() => effort?.onChange(levels[defaultIndex].id)}><RotateCcw aria-hidden /></button>
              </header>
              {hasSlider && <div className="cx-effort-track" style={{ '--cx-effort-position': index / (levels.length - 1) } as CSSProperties}>
                <span className="cx-effort-fill" aria-hidden />
                <span className="cx-effort-ticks" aria-hidden>{levels.map((item, i) => <i key={item.id} data-filled={i < index} />)}</span>
                <input type="range" min={0} max={levels.length - 1} step={1} value={index} aria-label={translate('Reasoning effort', "推理强度")} aria-valuetext={level.label}
                  onChange={(event) => effort?.onChange(levels[event.currentTarget.valueAsNumber].id)} />
              </div>}
            </div>
          </div>}
        </Dialog>
      </Popover>
    </DialogTrigger>
  </div>
}
