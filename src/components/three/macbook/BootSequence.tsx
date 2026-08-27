'use client'

import { useSceneStore } from '@/stores/useSceneStore'
import { cn } from '@/lib/utils/cn'

const LINES = [
  'Initializing Workspace…',
  'Loading Projects…',
  'Loading Research…',
  'Loading AI Assistant…',
]

/**
 * The OS boot sequence, rendered as real DOM inside the screen's <Html>.
 * Lines stream in via CSS stagger once bootPhase reaches 'booting' (no per-frame
 * React). Reduced motion shows them instantly. Phase 4 replaces this with the
 * real workspace handoff at bootPhase === 'ready'.
 */
export function BootSequence() {
  const bootPhase = useSceneStore((s) => s.bootPhase)
  const booting = bootPhase === 'booting' || bootPhase === 'ready'
  const done = bootPhase === 'ready'

  return (
    <div
      className="flex h-full w-full select-none flex-col justify-center gap-2 px-[7%] font-mono text-fg"
      style={{ fontSize: '2.6cqw' }}
      aria-hidden
    >
      <p className="mb-3 tracking-[0.18em] text-fg-subtle" style={{ fontSize: '1.9cqw' }}>
        HARI&nbsp;OS
      </p>
      {LINES.map((line, i) => (
        <p
          key={line}
          className={cn(
            'flex items-center gap-3 transition-all duration-500 ease-[var(--ease-out-soft)] motion-reduce:transition-none',
            booting ? 'translate-y-0 opacity-100' : 'translate-y-1 opacity-0',
          )}
          style={{ transitionDelay: booting ? `${i * 160}ms` : '0ms' }}
        >
          <span className="text-success">›</span>
          <span>{line}</span>
        </p>
      ))}
      <p
        className={cn(
          'mt-3 tracking-[0.1em] text-glow transition-opacity duration-500 motion-reduce:transition-none',
          done ? 'opacity-100' : 'opacity-0',
        )}
        style={{ transitionDelay: done ? '200ms' : '0ms' }}
      >
        Workspace ready_
      </p>
    </div>
  )
}
