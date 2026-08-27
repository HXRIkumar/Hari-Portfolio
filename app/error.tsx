'use client'

import { useEffect } from 'react'
import { Cta, ctaClasses } from '@/components/ui/Cta'

/**
 * Route-level error boundary. Catches throws from any segment below the root
 * layout — the header, footer and skip links survive, so the page stays
 * navigable. A failure inside the 3D scene should never reach here: it is caught
 * next to the canvas and degraded to the poster / flat workspace instead.
 */
export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[route error]', error)
  }, [error])

  return (
    <section className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <p className="label-mono mb-4">Error · Something broke</p>
        <h1
          className="font-display font-black tracking-tight text-fg"
          style={{ fontSize: 'clamp(2.25rem, 7vw, 4.5rem)', lineHeight: 0.95 }}
        >
          This part didn&apos;t load
        </h1>
        <p className="mx-auto mt-4 max-w-md text-balance text-fg-muted">
          Something on this route threw while rendering. The rest of the site is fine — try
          again, or head somewhere solid.
        </p>
        {error.digest && (
          <p className="mt-3 font-mono text-xs text-fg-subtle">ref · {error.digest}</p>
        )}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={reset} className={ctaClasses('primary')}>
            Try again
          </button>
          <Cta href="/work" variant="secondary">
            See the work
          </Cta>
        </div>
      </div>
    </section>
  )
}
