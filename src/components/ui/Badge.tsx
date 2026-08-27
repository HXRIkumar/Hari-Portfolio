import { cn } from '@/lib/utils/cn'
import type { ReactNode } from 'react'

/** Generic small badge. */
export function Badge({
  children,
  className,
  tone = 'neutral',
}: {
  children: ReactNode
  className?: string
  tone?: 'neutral' | 'accent' | 'warning'
}) {
  const tones = {
    neutral: 'border-border bg-surface-2 text-fg-subtle',
    accent: 'border-accent/40 bg-accent/15 text-fg',
    warning: 'border-warning/40 bg-warning/10 text-warning',
  } as const
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[0.65rem] uppercase tracking-[0.12em]',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

/** Marks stand-in assets/content per the spec's "clearly marked as placeholders". */
export function PlaceholderBadge({ className }: { className?: string }) {
  return (
    <Badge tone="warning" className={className}>
      Placeholder
    </Badge>
  )
}
