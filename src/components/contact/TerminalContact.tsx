'use client'

import { useEffect, useRef, useState, type ComponentType, type SVGProps } from 'react'
import { ArrowUpRight, Download, Phone } from 'lucide-react'
import { Github, Linkedin } from '@/components/ui/icons/BrandIcons'
import { profile } from '@/content/profile'
import { PlaceholderBadge } from '@/components/ui/Badge'
import { usePrefsStore } from '@/stores/usePrefsStore'

type IconType = ComponentType<SVGProps<SVGSVGElement> & { size?: number }>

interface Channel {
  cmd: string
  value: string
  href: string
  icon: IconType
  external?: boolean
  download?: boolean
  placeholder?: boolean
}

// All real except the résumé PDF (placeholder until the file is provided).
const channels: Channel[] = [
  { cmd: 'email', value: profile.social.email, href: `mailto:${profile.social.email}`, icon: ArrowUpRight },
  { cmd: 'phone', value: profile.social.phone, href: `tel:${profile.social.phone.replace(/\s/g, '')}`, icon: Phone },
  { cmd: 'github', value: 'github.com/HXRIkumar', href: profile.social.github, icon: Github, external: true },
  { cmd: 'linkedin', value: 'linkedin.com/in/hari-k', href: profile.social.linkedin, icon: Linkedin, external: true },
  { cmd: 'resume', value: 'hari-k-resume.pdf', href: profile.social.resumeUrl, icon: Download, download: true, placeholder: true },
]

/* The closing beat: a faux terminal that "prints" the ways to reach Hari — on
 * brand with the portfolio-OS metaphor. Real, focusable links; the typed reveal
 * is opacity-only (content is always in the DOM) and respects reduced motion. */
export function TerminalContact() {
  const reduced = usePrefsStore((s) => s.prefersReducedMotion)
  const ref = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    if (reduced) {
      setShown(true)
      return
    }
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShown(true)
          io.disconnect()
        }
      },
      { threshold: 0.25 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [reduced])

  const reveal = (i: number) =>
    reduced
      ? undefined
      : {
          opacity: shown ? 1 : 0,
          transform: shown ? 'none' : 'translateY(3px)',
          transition: 'opacity 360ms ease, transform 360ms ease',
          transitionDelay: `${i * 80}ms`,
        }

  return (
    <div
      ref={ref}
      className="mx-auto max-w-xl overflow-hidden rounded-[var(--radius-lg)] border border-border bg-[oklch(0.16_0.004_265)] shadow-[0_28px_70px_-30px_oklch(0_0_0/0.8)]"
    >
      {/* titlebar */}
      <div className="flex items-center gap-3 border-b border-border/70 bg-surface-2/50 px-4 py-2.5">
        <div aria-hidden className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-[#ff5f57]" />
          <span className="size-2.5 rounded-full bg-[#febc2e]" />
          <span className="size-2.5 rounded-full bg-[#28c840]" />
        </div>
        <p className="flex-1 text-center font-mono text-[0.68rem] text-fg-subtle">
          hari@portfolio — zsh
        </p>
        <span aria-hidden className="w-12" />
      </div>

      {/* output */}
      <div className="space-y-1 px-5 py-5 font-mono text-[0.8rem] leading-relaxed sm:px-6 sm:text-sm">
        <p style={reveal(0)}>
          <Prompt />
          <span className="text-fg">whoami</span>
        </p>
        <p className="pb-2 text-fg-muted" style={reveal(1)}>
          {profile.name} · {profile.roles[0]}
        </p>

        <p style={reveal(2)}>
          <Prompt />
          <span className="text-fg">contact --list</span>
        </p>

        <ul className="pt-0.5">
          {channels.map((c, i) => (
            <li key={c.cmd} style={reveal(3 + i)}>
              <a
                href={c.href}
                {...(c.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                {...(c.download ? { download: true } : {})}
                className="group -mx-2 grid grid-cols-[4.75rem_1fr_auto] items-center gap-3 rounded-md px-2 py-1.5 transition-colors hover:bg-fg/[0.05] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <span className="text-success">{c.cmd}</span>
                <span className="truncate text-fg decoration-fg-subtle underline-offset-4 group-hover:underline">
                  {c.value}
                </span>
                <span className="flex items-center gap-2">
                  {c.placeholder && <PlaceholderBadge className="hidden scale-[0.7] sm:inline-flex" />}
                  <c.icon
                    size={14}
                    aria-hidden
                    className="shrink-0 text-fg-subtle transition group-hover:-translate-y-px group-hover:translate-x-px group-hover:text-fg"
                  />
                </span>
              </a>
            </li>
          ))}
        </ul>

        <p className="pt-2 text-fg-subtle/80" style={reveal(3 + channels.length)}>
          <span className="text-fg-subtle"># email is the fastest way to reach me</span>
        </p>
        <p className="pt-1" style={reveal(4 + channels.length)}>
          <Prompt />
          <span
            aria-hidden
            className="ml-0.5 inline-block h-[1.05em] w-[0.55em] translate-y-[0.16em] bg-fg/70 motion-safe:animate-pulse"
          />
        </p>
      </div>
    </div>
  )
}

function Prompt() {
  return (
    <span aria-hidden>
      <span className="text-success">hari@portfolio</span>
      <span className="text-fg-subtle"> ~ </span>
      <span className="text-accent">%</span>{' '}
    </span>
  )
}
