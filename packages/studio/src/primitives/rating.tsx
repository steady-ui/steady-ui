import { useSteadyText } from '../tokens/locale'
import { useId, useState } from 'react'
import type { ReactNode } from 'react'
import * as Radio from '@radix-ui/react-radio-group'
import { PrimitiveIcon } from '../tokens/primitive-icons'
import './rating.css'

export type SteadyRatingProps = {
  count?: number
  value?: number
  defaultValue?: number
  onChange?: (value: number) => void
  fractions?: 1 | 2
  readOnly?: boolean
  disabled?: boolean
  size?: 'sm' | 'md' | 'lg'
  label?: ReactNode
}

export function SteadyRating({
  count = 5, value, defaultValue = 0, onChange, fractions = 1,
  readOnly = false, disabled = false, size = 'md', label,
}: SteadyRatingProps) {
  const translate = useSteadyText()
  const id = useId()
  const [localValue, setLocalValue] = useState(defaultValue)
  const stars = Number.isFinite(count) ? Math.max(1, Math.floor(count)) : 5
  const steps = fractions === 2 ? 2 : 1
  const current = value ?? localValue
  const selection = Number.isFinite(current) ? Math.max(0, Math.min(stars, Math.round(current * steps) / steps)) : 0
  const iconSize = { sm: 14, md: 18, lg: 22 }[size]
  const symbols = Array.from({ length: stars }, (_, index) => {
    const filled = Math.min(1, Math.max(0, selection - index))
    return <div className="cx-rating-star" key={index}>
      <div className="cx-rating-symbol" aria-hidden="true">
        <PrimitiveIcon name="star" size={iconSize} />
        {filled > 0 && <PrimitiveIcon name="starFilled" size={iconSize}
          className="cx-rating-fill" data-half={filled === 0.5 || undefined} />}
      </div>
      {!readOnly && <div className="cx-rating-options">
        {Array.from({ length: steps }, (_, step) => {
          const option = index + (step + 1) / steps
          return <Radio.Item key={option} value={String(option)} aria-label={translate("{option} of {stars} stars", "{option} 星，共 {stars} 星", { option, stars })} />
        })}
      </div>}
    </div>
  })

  return <div className="cx-rating" data-size={size} data-readonly={readOnly || undefined} data-disabled={disabled || undefined}>
    {label != null && <span className="cx-rating-label" id={`${id}-label`}>{label}</span>}
    {readOnly
      ? <div className="cx-rating-stars" role="img" aria-label={translate("{selection} of {stars} stars", "{selection} 星，共 {stars} 星", { selection, stars })}>{symbols}</div>
      : <Radio.Root className="cx-rating-stars" aria-label={label == null ? translate('Rating', '评分') : undefined}
        aria-labelledby={label != null ? `${id}-label` : undefined} disabled={disabled} loop
        value={String(selection)} onValueChange={next => {
          const rating = Number(next)
          if (value === undefined) setLocalValue(rating)
          onChange?.(rating)
        }}>
        {symbols}
      </Radio.Root>}
  </div>
}
