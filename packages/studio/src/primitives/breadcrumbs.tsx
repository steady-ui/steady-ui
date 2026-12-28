import { useSteadyText } from '../tokens/locale'
import { ChevronRight, Ellipsis } from 'lucide-react'
import type { ReactNode } from 'react'
import { SteadyIconButton } from './button'
import { SteadyMenu } from './overlays'
import './breadcrumbs.css'

export type BreadcrumbItem = { label: ReactNode; href?: string; onClick?: () => void; icon?: ReactNode }
export type BreadcrumbsProps = { items: readonly BreadcrumbItem[]; label?: string; className?: string; maxItems?: number }

export function Breadcrumbs(inputProps: BreadcrumbsProps) {
  const translate = useSteadyText()
  const { items, label = translate('Breadcrumbs', '面包屑'), className, maxItems = items.length } = inputProps
  if (!items.length) return null
  const limit = Number.isFinite(maxItems) ? Math.max(2, Math.trunc(maxItems)) : items.length
  const overflow = items.length > limit
  const first = overflow && limit === 2 ? 0 : 1
  const resume = overflow ? items.length - (limit - first - 1) : first
  const hidden = items.slice(first, resume)
  const overflowLabel = translate('More paths', '更多路径')
  return <nav aria-label={label} className={['cx-breadcrumbs', className].filter(Boolean).join(' ')}>
    <ol>
      {items.map(({ label: content, href, onClick, icon }, index) => {
        if (index === first && overflow) return <li key="overflow">
          {index > 0 && <ChevronRight aria-hidden />}
          <SteadyMenu label={overflowLabel} trigger={<SteadyIconButton label={overflowLabel} icon={<Ellipsis aria-hidden />} />}
            groups={[{ items: hidden.map((item, i) => ({ id: String(i), label: item.label, icon: item.icon,
              href: item.href, disabled: !item.href && !item.onClick })) }]}
            onAction={id => { const item = hidden[Number(id)]; if (!item.href) item.onClick?.() }} />
        </li>
        if (overflow && index > first && index < resume) return null
        const current = index === items.length - 1
        const children = <>{icon}{content}</>
        return <li key={index}>
          {index > 0 && <ChevronRight aria-hidden="true" />}
          {href && !current ? <a className="cx-breadcrumb-link" href={href}>{children}</a>
            : !href && onClick ? <button type="button" className="cx-breadcrumb-link" onClick={onClick} aria-current={current ? 'page' : undefined}>{children}</button>
              : <span className="cx-breadcrumb-link" aria-current={current ? 'page' : undefined}>{children}</span>}
        </li>
      })}
    </ol>
  </nav>
}

export { Breadcrumbs as SteadyBreadcrumbs }
