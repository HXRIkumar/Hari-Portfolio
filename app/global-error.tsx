'use client'

import { useEffect } from 'react'
import './globals.css'
import { fontVariables } from '@/lib/fonts'
import { ctaClasses } from '@/components/ui/Cta'

/**
 * Last resort. `global-error` replaces the root layout, so this file owns its own
 * <html>/<body> and cannot rely on anything the layout renders (no header,
 * footer or providers). Reached only when the root layout itself throws.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[global error]', error)
  }, [error])

  return (
    <html lang="en" className={fontVariables}>
      <body className="min-h-dvh antialiased">
        <main className="grid min-h-dvh place-items-center px-6 text-center">
          <div>
            <p className="label-mono mb-4">Error · Application</p>
            <h1
              className="font-display font-black tracking-tight text-fg"
              style={{ fontSize: 'clamp(2.25rem, 7vw, 4.5rem)', lineHeight: 0.95 }}
            >
              The site failed to start
            </h1>
            <p className="mx-auto mt-4 max-w-md text-balance text-fg-muted">
              Something threw before the page could render. Reloading usually clears it.
            </p>
            {error.digest && (
              <p className="mt-3 font-mono text-xs text-fg-subtle">ref · {error.digest}</p>
            )}
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <button type="button" onClick={reset} className={ctaClasses('primary')}>
                Reload the app
              </button>
              {/* A plain anchor, not next/link — global-error means the app shell
                  itself threw, so a client-side navigation is exactly what we must
                  not attempt. A full document load is the recovery path. */}
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              <a href="/" className={ctaClasses('secondary')}>
                Back home
              </a>
            </div>
          </div>
        </main>
      </body>
    </html>
  )
}
