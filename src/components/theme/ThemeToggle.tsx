'use client'

import { useSyncExternalStore } from 'react'
import { applyTheme, type Theme } from '@/lib/theme'
import styles from './ThemeToggle.module.css'

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  return () => observer.disconnect()
}

const readTheme = (): Theme => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')

export function ThemeToggle({ className }: { className?: string }) {
  // The server cannot know the stored theme, so it renders a neutral label.
  const theme = useSyncExternalStore(subscribe, readTheme, () => null)
  const next: Theme = theme === 'dark' ? 'light' : 'dark'

  function toggle() {
    applyTheme(next)
    try {
      localStorage.setItem('theme', next)
    } catch {
      // Storage can be blocked; the switch still works for this page view.
    }
  }

  return (
    <button
      type="button"
      className={className ? `${styles.toggle} ${className}` : styles.toggle}
      onClick={toggle}
      aria-label={theme ? `Switch to ${next} theme` : 'Switch colour theme'}
    >
      {/* Both icons render; CSS shows the one for the theme you would switch to. */}
      <svg className={styles.moon} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <path d="M13.5 9.6A5.75 5.75 0 0 1 6.4 2.5a5.75 5.75 0 1 0 7.1 7.1Z" fill="currentColor" />
      </svg>
      <svg className={styles.sun} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <circle cx="8" cy="8" r="3" fill="currentColor" />
        <path
          d="M8 1v1.6M8 13.4V15M1 8h1.6M13.4 8H15M3.05 3.05l1.13 1.13M11.82 11.82l1.13 1.13M3.05 12.95l1.13-1.13M11.82 4.18l1.13-1.13"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    </button>
  )
}
