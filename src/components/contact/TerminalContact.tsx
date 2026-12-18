import { ArrowUpRight, Mail } from 'lucide-react'
import { Github, Linkedin } from '@/components/ui/icons/BrandIcons'
import { profile } from '@/content/profile'

const channels = [
  {
    label: 'Email',
    value: profile.social.email,
    href: `mailto:${profile.social.email}`,
    icon: Mail,
  },
  {
    label: 'GitHub',
    value: 'github.com/HXRIkumar',
    href: profile.social.github,
    icon: Github,
  },
  {
    label: 'LinkedIn',
    value: 'linkedin.com/in/hari-k-83569a31b',
    href: profile.social.linkedin,
    icon: Linkedin,
  },
] as const

/** Kept under its historical export name to avoid a noisy file move. The visual is
 * now a direct contact panel, not a faux terminal. */
export function TerminalContact() {
  return (
    <div className="mx-auto max-w-4xl overflow-hidden rounded-[var(--radius-xl)] border border-border-strong bg-surface-1 shadow-[0_28px_70px_-38px_oklch(0_0_0/0.85)]">
      <div className="grid gap-8 p-6 sm:p-9 lg:grid-cols-[0.85fr_1.15fr] lg:p-12">
        <div>
          <p className="label-mono text-accent">Start with context</p>
          <h2 className="mt-4 text-2xl font-semibold leading-tight text-fg sm:text-3xl">
            What are you trying to ship?
          </h2>
          <p className="mt-4 leading-relaxed text-fg-muted">
            A useful first message includes the problem, current system, deadline and what a successful handover looks like.
          </p>
          <p className="mt-5 text-sm leading-relaxed text-fg-subtle">
            Please do not send passwords, API keys, private customer data or payment details by email.
          </p>
        </div>

        <ul className="divide-y divide-border border-y border-border">
          {channels.map(({ label, value, href, icon: Icon }) => (
            <li key={label}>
              <a
                href={href}
                {...(href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                className="group grid grid-cols-[2.5rem_1fr_auto] items-center gap-4 py-5 focus-visible:outline-offset-4"
              >
                <span className="grid size-10 place-items-center rounded-[var(--radius-sm)] border border-border bg-surface-2 text-fg-muted group-hover:text-fg">
                  <Icon width={17} height={17} aria-hidden />
                </span>
                <span>
                  <span className="block font-mono text-[0.68rem] uppercase tracking-[0.12em] text-fg-subtle">
                    {label}
                  </span>
                  <span className="mt-1 block text-sm text-fg group-hover:underline group-hover:underline-offset-4 sm:text-base">
                    {value}
                  </span>
                </span>
                <ArrowUpRight size={17} className="text-fg-subtle transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
