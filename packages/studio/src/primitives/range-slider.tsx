import { message } from '../tokens/control-messages'
import { useSteadyConfig } from '../tokens/provider'
import { useState } from 'react'
import { NumberInput } from './number-input'
import { Label, Slider, SliderFill, SliderOutput, SliderThumb, SliderTrack } from 'react-aria-components'
import './range-slider.css'

export type RangeSliderValue = [number, number]
export type RangeSliderProps = {
  label: string
  value?: RangeSliderValue
  defaultValue?: RangeSliderValue
  onChange?: (range: RangeSliderValue) => void
  min?: number
  max?: number
  step?: number
  unit?: string
  disabled?: boolean
  withInputs?: boolean
}

// Keep an incomplete edit local. Only a valid, committed value moves the thumb.
function BoundInput({ label, value, min, max, step, disabled, onCommit }: {
  label: string; value: number; min: number; max: number; step: number; disabled?: boolean
  onCommit: (value: number) => void
}) {
  const [draft, setDraft] = useState<number | null | undefined>()
  function commit(input: HTMLInputElement) {
    if (draft !== undefined && input.validity.valid && Number.isFinite(input.valueAsNumber)) onCommit(input.valueAsNumber)
    setDraft(undefined)
  }
  return <NumberInput aria-label={label} value={draft === undefined ? value : draft}
    min={min} max={max} step={step} disabled={disabled} onChange={setDraft}
    onBlur={event => commit(event.currentTarget)}
    onKeyDown={event => {
      if (event.key === 'Enter') {
        event.preventDefault()
        if (event.currentTarget.reportValidity()) commit(event.currentTarget)
      } else if (event.key === 'Escape') {
        event.preventDefault()
        setDraft(undefined)
      }
    }} />
}

export function RangeSlider({ label, value, defaultValue, onChange, min = 0, max = 100,
  step = 1, unit = '', disabled, withInputs = false }: RangeSliderProps) {
  const { messages: t } = useSteadyConfig()
  return <Slider<RangeSliderValue> className="cx-range-slider" value={value} defaultValue={defaultValue ?? [min, max]}
    minValue={min} maxValue={max} step={step} isDisabled={disabled} onChange={onChange}>
    {({ state }) => <>
      <div className="cx-range-heading"><Label>{label}</Label>
        {withInputs ? <div className="cx-range-values">
          <BoundInput label={message(t.lowerBound, { name: label })} value={state.values[0]} min={min} max={state.values[1]}
            step={step} disabled={disabled} onCommit={n => state.setThumbValue(0, n)} />
          <span aria-hidden="true">–</span>
          <BoundInput label={message(t.upperBound, { name: label })} value={state.values[1]} min={state.values[0]} max={max}
            step={step} disabled={disabled} onCommit={n => state.setThumbValue(1, n)} />
          {unit && <span>{unit}</span>}
        </div> : <SliderOutput>{state.values.join(' – ') + unit}</SliderOutput>}
      </div>
      <SliderTrack className="cx-range-track">
        <div className="cx-range-rail"><SliderFill /></div>
        <SliderThumb index={0} className="cx-range-thumb" aria-label={message(t.lowerBound, { name: label })} />
        <SliderThumb index={1} className="cx-range-thumb" aria-label={message(t.upperBound, { name: label })} />
      </SliderTrack>
    </>}
  </Slider>
}

export { RangeSlider as SteadyRangeSlider }
