import { cn } from '@/lib/utils/cn'
import type { ReactNode } from 'react'

/** Small mono tag for tech stacks and metadata. */
export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-[var(--radius-sm)] border border-border bg-surface-2',
        'px-2.5 py-1 font-mono text-xs tracking-wide text-fg-muted',
        className,
      )}
    >
      {children}
    </span>
  )
}
