import { Cta } from '@/components/ui/Cta'

export default function NotFound() {
  return (
    <section className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <p className="label-mono mb-4">Error · 404</p>
        <h1
          className="font-display font-black tracking-tight text-fg"
          style={{ fontSize: 'clamp(3rem, 10vw, 7rem)', lineHeight: 0.9 }}
        >
          404
        </h1>
        <p className="mx-auto mt-4 max-w-md text-balance text-fg-muted">
          That route isn’t part of the workspace. Let’s get you back to something real.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Cta href="/" variant="primary">
            Back home
          </Cta>
          <Cta href="/work" variant="secondary">
            See the work
          </Cta>
        </div>
      </div>
    </section>
  )
}
