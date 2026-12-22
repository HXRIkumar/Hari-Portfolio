'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { navSections, RESUME_URL } from '@/content/site'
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
    <div className="min-[900px]:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? 'Close menu' : 'Open menu'}
        onClick={() => setOpen((v) => !v)}
        className="grid size-11 place-items-center rounded-[var(--radius-md)] text-fg"
      >
        {open ? <X size={24} aria-hidden /> : <Menu size={24} aria-hidden />}
      </button>

      {open && (
        <div
          id="mobile-menu"
          ref={panelRef}
          className="site-menu"
        >
          <ul className="flex flex-col">
            {navSections.map((s) => {
              const isAnchor = s.href.includes('#')
              const active = !isAnchor && (pathname === s.href || pathname.startsWith(`${s.href}/`))
              return (
                <li key={s.id}>
                  <Link
                    href={s.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'block rounded-[var(--radius-sm)] px-4 py-3 text-lg transition-colors',
                      active ? 'bg-surface-3 text-fg' : 'text-fg-muted hover:bg-surface-3 hover:text-fg',
                    )}
                  >
                    {s.label}
                  </Link>
                </li>
              )
            })}
            <li><a href={RESUME_URL} className="block rounded-[var(--radius-sm)] px-4 py-3 text-lg text-fg-muted hover:bg-surface-3 hover:text-fg">Résumé</a></li>
          </ul>
        </div>
      )}
    </div>
  )
}
