'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { navSections } from '@/content/site'
import { cn } from '@/lib/utils/cn'

/** Accessible mobile disclosure menu for the top bar. */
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
        className="-mr-2.5 grid size-11 place-items-center rounded-full text-fg transition-colors hover:bg-white/5"
      >
        {open ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
      </button>

      {open && (
        <div
          id="mobile-menu"
          ref={panelRef}
          className="topbar__menu"
        >
          <ul className="page-container flex flex-col divide-y divide-white/[0.06]">
            {navSections.map((s) => {
              const isAnchor = s.href.includes('#')
              const active = !isAnchor && (pathname === s.href || pathname.startsWith(`${s.href}/`))
              return (
                <li key={s.id}>
                  <Link
                    href={s.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex min-h-12 items-center px-1 text-lg transition-colors',
                      active ? 'text-fg' : 'text-fg-muted hover:text-fg',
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
