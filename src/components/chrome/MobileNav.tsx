'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { navSections } from '@/content/site'
import { cn } from '@/lib/utils/cn'

/** Accessible mobile disclosure menu (the OS menubar on small screens). */
export function MobileNav() {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const panelRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  // close on route change
  useEffect(() => {
    setOpen(false)
  }, [pathname])

  // close on Escape; restore focus to trigger
  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <div className="md:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? 'Close menu' : 'Open menu'}
        onClick={() => setOpen((v) => !v)}
        className="grid size-9 place-items-center rounded-[var(--radius-sm)] border border-border bg-surface-2 text-fg-muted transition-colors hover:text-fg"
      >
        {open ? <X size={18} aria-hidden /> : <Menu size={18} aria-hidden />}
      </button>

      {open && (
        <div
          id="mobile-menu"
          ref={panelRef}
          className="panel absolute inset-x-4 top-[4.5rem] z-50 rounded-[var(--radius-lg)] p-2"
        >
          <ul className="flex flex-col">
            {navSections.map((s) => {
              const isAnchor = s.href.includes('#')
              const active = isAnchor
                ? pathname === '/'
                : pathname === s.href || pathname.startsWith(`${s.href}/`)
              return (
                <li key={s.id}>
                  <Link
                    href={s.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex items-center justify-between rounded-[var(--radius-sm)] px-4 py-3',
                      'font-mono text-xs uppercase tracking-[0.12em] transition-colors',
                      active
                        ? 'bg-surface-2 text-fg'
                        : 'text-fg-subtle hover:bg-surface-2 hover:text-fg',
                    )}
                  >
                    {s.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
