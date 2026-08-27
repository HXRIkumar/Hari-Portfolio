import Link from 'next/link'
import { cn } from '@/lib/utils/cn'
import type { ComponentProps, ReactNode } from 'react'

type Variant = 'primary' | 'secondary' | 'ghost'

const base =
  'inline-flex items-center justify-center gap-2 rounded-[var(--radius-md)] font-medium ' +
  'text-sm leading-none transition-colors duration-200 ease-[var(--ease-standard)] ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ' +
  'min-h-11 px-5 select-none'

const variants: Record<Variant, string> = {
  primary: 'bg-fg text-bg hover:bg-fg-muted',
  secondary:
    'bg-surface-2 text-fg border border-border hover:border-border-strong hover:bg-surface-3',
  ghost: 'text-fg-muted hover:text-fg hover:bg-surface-2',
}

/** The Cta look, for the rare action that must be a real `<button>` (e.g. the
 *  route error page's reset) rather than a link. */
export function ctaClasses(variant: Variant = 'primary', className?: string) {
  return cn(base, variants[variant], className)
}

interface CtaProps extends Omit<ComponentProps<typeof Link>, 'className'> {
  variant?: Variant
  className?: string
  children: ReactNode
  download?: boolean
}

/** Primary navigational action — internal via next/link, or a plain anchor for
 *  external links and downloads (so PDFs don't get hijacked by the router). */
export function Cta({
  variant = 'primary',
  className,
  children,
  href,
  download,
  ...props
}: CtaProps) {
  const isExternal = typeof href === 'string' && /^https?:|^mailto:/.test(href)
  const classes = cn(base, variants[variant], className)

  if (isExternal || download) {
    return (
      <a
        href={href as string}
        className={classes}
        {...(download ? { download: true } : {})}
        {...(isExternal ? { rel: 'noopener noreferrer' } : {})}
        {...(props as ComponentProps<'a'>)}
      >
        {children}
      </a>
    )
  }
  return (
    <Link href={href} className={classes} {...props}>
      {children}
    </Link>
  )
}
