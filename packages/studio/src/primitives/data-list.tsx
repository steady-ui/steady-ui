import type { CSSProperties, HTMLAttributes, ReactNode, Ref } from 'react'
import './data-list.css'

export type DataListItem = {
  id?: string
  label: ReactNode
  value: ReactNode
}

export type DataListProps = Omit<HTMLAttributes<HTMLDListElement>, 'children'> & {
  items: readonly DataListItem[]
  orientation?: 'horizontal' | 'vertical'
  withDivider?: boolean
  labelWidth?: number | string
  ref?: Ref<HTMLDListElement>
}

export function DataList({ items, orientation = 'horizontal', withDivider, labelWidth, className, style, ...props }: DataListProps) {
  const width = typeof labelWidth === 'number' ? `${labelWidth}px` : labelWidth
  return <dl {...props} className={['cx-data-list', className].filter(Boolean).join(' ')}
    data-orientation={orientation} data-divider={withDivider || undefined}
    style={{ '--cx-data-list-label-width': width, ...style } as CSSProperties}>
    {items.map(({ id, label, value }, i) => <div key={id ?? i} className="cx-data-list-item">
      <dt>{label}</dt><dd>{value}</dd>
    </div>)}
  </dl>
}

export { DataList as SteadyDataList }
