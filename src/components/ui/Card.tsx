import { createElement } from 'react'
import { cn } from '@/lib/utils/cn'
import type { ElementType, ReactNode } from 'react'

/** Workstation panel surface. Polymorphic via createElement (avoids the R3F JSX
 *  augmentation collapsing intrinsic children to `never`). */
export function Card({
  children,
  className,
  as = 'div',
}: {
  children: ReactNode
  className?: string
  as?: ElementType
}) {
  return createElement(
    as,
    { className: cn('panel rounded-[var(--radius-lg)] p-6 transition-colors duration-200', className) },
    children,
  )
}
