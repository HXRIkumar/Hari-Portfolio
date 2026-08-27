import Image from 'next/image'
import { ArrowRight, Download, ChevronDown } from 'lucide-react'
import { profile } from '@/content/profile'
import { Cta } from '@/components/ui/Cta'
import { RoleSwitcher } from './RoleSwitcher'

/**
 * Two-sided hero: an OS "account / login" identity panel on the left, the closed
 * MacBook (the signature) on the right. Poster-first — the right side is a tiny
 * pre-rendered still of the real model, so the LCP element stays the DOM name
 * text and the 100/0.7s scores hold. (Phase: the live canvas then takes over to
 * drive move-to-center + lid-open — wired next.)
 */
export function LandingHero() {
  return (
    <section
      aria-label="Introduction"
      className="relative min-h-dvh overflow-hidden"
    >
      {/* ambient emitted light — warm, kept left/centre so it doesn't wash the laptop */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            'radial-gradient(46% 50% at 32% 42%, oklch(0.97 0.03 95 / 0.07), transparent 72%)',
        }}
      />

      <div className="page-container grid min-h-dvh grid-cols-1 items-center gap-12 pb-16 pt-28 lg:grid-cols-[1.04fr_0.96fr] lg:gap-8 lg:pb-0 lg:pt-24">
        {/* ── LEFT: identity ── */}
        <div className="order-2 lg:order-1">
          {/* account tile — you're about to log into Hari's workspace */}
          <div className="flex items-center gap-3.5">
            <span className="relative inline-flex">
              <span className="overflow-hidden rounded-full border border-border-strong">
                <Image
                  src="/images/hari.webp"
                  alt="Hari K"
                  width={120}
                  height={120}
                  priority
                  className="size-[58px] object-cover grayscale-[0.25] [object-position:50%_20%]"
                />
              </span>
              <span
                aria-hidden
                className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-bg bg-success"
              />
            </span>
            <div className="leading-tight">
              <p className="font-mono text-xs tracking-[0.14em] text-fg-muted">
                <span className="text-success">●</span> Available for work
              </p>
              <p className="mt-1 font-mono text-[0.7rem] uppercase tracking-[0.14em] text-fg-subtle">
                AI / ML Engineer · India
              </p>
            </div>
          </div>

          <h1
            className="mt-8 font-display font-black tracking-tight text-fg"
            style={{ fontSize: 'clamp(3.25rem, 9vw, 7rem)', lineHeight: 0.9 }}
          >
            HARI K
          </h1>

          <p className="mt-4 text-2xl font-medium text-fg sm:text-3xl">
            <RoleSwitcher roles={profile.roles} />
          </p>

          <p className="mt-5 max-w-md text-balance text-base leading-relaxed text-fg-muted">
            {profile.tagline}
          </p>

          <div className="mt-9 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
            <Cta href="/work" variant="primary">
              Explore Projects
              <ArrowRight size={16} aria-hidden />
            </Cta>
            <Cta href={profile.social.resumeUrl} variant="secondary" download>
              Download Resume
              <Download size={16} aria-hidden />
            </Cta>
          </div>
        </div>

        {/* ── RIGHT: the closed MacBook (signature) ── */}
        <div className="relative order-1 flex items-center justify-center lg:order-2">
          {/* calm glow behind the machine */}
          <div
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[120%] w-[120%] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-70 blur-3xl"
            style={{
              background: 'radial-gradient(circle, oklch(0.7 0.03 250 / 0.12), transparent 60%)',
            }}
          />
          {/* Static 5.7 KB webp (immutable-cached), high fetch priority — fast
              decode, no /_next/image cold-start, minimal HTML. It's the largest
              hero element so it's the LCP candidate; keep it light + early. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/posters/macbook-closed.webp"
            alt="Hari's MacBook — closed, waiting to boot the portfolio workspace"
            width={1280}
            height={914}
            fetchPriority="high"
            decoding="async"
            className="h-auto w-full max-w-[640px]"
          />
        </div>
      </div>

      {/* scroll cue — ties to the OS metaphor */}
      <a
        href="#about"
        className="absolute bottom-7 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-1.5 text-fg-subtle transition-colors hover:text-fg lg:flex"
        aria-label="Scroll to enter the workspace"
      >
        <span className="font-mono text-[0.65rem] uppercase tracking-[0.2em]">
          Scroll to enter
        </span>
        <ChevronDown size={16} aria-hidden className="animate-bounce motion-reduce:animate-none" />
      </a>
    </section>
  )
}
