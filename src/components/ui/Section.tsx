import { cn } from '@/lib/utils/cn'
import type { ReactNode } from 'react'

interface SectionProps {
  id?: string
  /** mono eyebrow label above the heading */
  eyebrow?: string
  title?: string
  intro?: ReactNode
  children: ReactNode
  className?: string
  containerClassName?: string
}

/** Standard page section with the workstation rhythm + a11y landmark heading. */
export function Section({
  id,
  eyebrow,
  title,
  intro,
  children,
  className,
  containerClassName,
}: SectionProps) {
  const labelId = id ? `${id}-title` : undefined
  return (
    <section
      id={id}
      aria-labelledby={title ? labelId : undefined}
      className={cn('scroll-mt-24 py-20 sm:py-28', className)}
    >
      <div className={cn('page-container', containerClassName)}>
        {(eyebrow || title || intro) && (
          <header className="mb-12 max-w-2xl">
            {eyebrow && <p className="label-mono mb-3">{eyebrow}</p>}
            {title && (
              <h2
                id={labelId}
                className="text-3xl font-bold text-fg sm:text-4xl"
                style={{ lineHeight: 1.05 }}
              >
                {title}
              </h2>
            )}
            {intro && <div className="mt-4 text-balance text-fg-muted">{intro}</div>}
          </header>
        )}
        {children}
      </div>
    </section>
  )
}
