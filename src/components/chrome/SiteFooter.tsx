import Link from 'next/link'
import { Mail } from 'lucide-react'
import { Github, Linkedin } from '@/components/ui/icons/BrandIcons'
import { profile } from '@/content/profile'
import { navSections } from '@/content/site'

const socials = [
  { label: 'Email', href: `mailto:${profile.social.email}`, icon: Mail },
  { label: 'GitHub', href: profile.social.github, icon: Github },
  { label: 'LinkedIn', href: profile.social.linkedin, icon: Linkedin },
]

export function SiteFooter() {
  return (
    <footer className="border-t border-border/60 py-12">
      <div className="page-container flex flex-col gap-8 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-display text-sm font-bold text-fg">{profile.name}</p>
          <p className="mt-1 max-w-xs text-sm text-fg-subtle">{profile.tagline}</p>
        </div>

        <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
          {navSections.map((s) => (
            <Link
              key={s.id}
              href={s.href}
              className="font-mono text-xs uppercase tracking-[0.12em] text-fg-subtle transition-colors hover:text-fg"
            >
              {s.label}
            </Link>
          ))}
        </nav>

        <ul className="flex items-center gap-2">
          {socials.map(({ label, href, icon: Icon }) => {
            const external = href.startsWith('http')
            return (
              <li key={label}>
                <a
                  href={href}
                  aria-label={label}
                  {...(external ? { rel: 'noopener noreferrer', target: '_blank' } : {})}
                  className="grid size-9 place-items-center rounded-[var(--radius-sm)] border border-border bg-surface-2 text-fg-muted transition-colors hover:border-border-strong hover:text-fg"
                >
                  <Icon size={16} aria-hidden />
                </a>
              </li>
            )
          })}
        </ul>
      </div>
      <div className="page-container mt-8 space-y-1">
        <p className="font-mono text-[0.7rem] text-fg-subtle">
          © {new Date().getFullYear()} {profile.name}. Built with Next.js and React Three Fiber; the 3D scene is modelled and baked in Blender from Python scripts.
        </p>
        <p className="font-mono text-[0.7rem] text-fg-subtle">
          This site uses privacy-friendly analytics to understand how visitors use it.
        </p>
      </div>
    </footer>
  )
}
