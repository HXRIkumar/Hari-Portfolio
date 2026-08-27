import { Badge } from '@/components/ui/Badge'

/**
 * Static fallback shown instead of WebGL on phones / low-tier / reduced-motion /
 * no-WebGL2 (useCanRender3D → 'poster'), and as the Suspense fallback while the
 * canvas loads. A CSS facsimile of the open, booted MacBook — zero Three.js.
 * Phase 7 swaps in a pre-rendered image of the real model.
 */
export function ScenePoster({ reason }: { reason?: 'fallback' | 'loading' }) {
  return (
    <div className="grid min-h-[70vh] place-items-center px-6 py-20">
      <div className="flex w-full max-w-md flex-col items-center text-center">
        {/* CSS MacBook */}
        <div aria-hidden className="w-full max-w-sm [perspective:1200px]">
          <div className="origin-bottom [transform:rotateX(8deg)]">
            {/* screen */}
            <div className="panel relative mx-auto aspect-[16/10] w-[86%] overflow-hidden rounded-t-[14px] rounded-b-sm border-b-0">
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'radial-gradient(120% 90% at 50% 0%, oklch(0.3 0.02 250 / 0.5), #04070d 70%)',
                }}
              />
              <div className="absolute inset-0 flex flex-col justify-center gap-1.5 px-6 text-left font-mono text-[0.6rem] text-fg-muted">
                <span className="mb-1 tracking-[0.2em] text-fg-subtle">HARI OS</span>
                <span>
                  <span className="text-success">›</span> Initializing Workspace…
                </span>
                <span>
                  <span className="text-success">›</span> Loading Projects…
                </span>
                <span>
                  <span className="text-success">›</span> Loading AI Assistant…
                </span>
                <span className="text-glow">Workspace ready_</span>
              </div>
            </div>
            {/* base */}
            <div className="relative mx-auto h-3 w-full rounded-b-[10px] rounded-t-sm bg-surface-3 shadow-[0_18px_40px_-12px_oklch(0_0_0/0.7)]">
              <div className="absolute left-1/2 top-0 h-1 w-16 -translate-x-1/2 rounded-b-md bg-surface-2" />
            </div>
          </div>
        </div>

        <div className="mt-8 flex items-center gap-2">
          <Badge tone="neutral">Workspace</Badge>
          {reason === 'fallback' && <Badge tone="neutral">Lightweight mode</Badge>}
        </div>
        <p className="mt-3 text-balance text-sm text-fg-muted">
          {reason === 'fallback'
            ? 'The full interactive 3D workspace runs on desktop. Everything below is the same content, fully accessible.'
            : 'Booting the workspace…'}
        </p>
      </div>
    </div>
  )
}
