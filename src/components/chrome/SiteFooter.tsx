import { profile } from '@/content/profile'
import { footerLine } from '@/content/home'

const links = [
  { label: 'Email', href: `mailto:${profile.social.email}` },
  { label: 'GitHub', href: profile.social.github },
  { label: 'LinkedIn', href: profile.social.linkedin },
]

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="page-container site-footer__row">
        <p className="site-footer__line">{footerLine}</p>
        <ul className="site-footer__links">
          {links.map(({ label, href }) => {
            const external = href.startsWith('http')
            return (
              <li key={label}>
                <a href={href} {...(external ? { rel: 'noopener noreferrer', target: '_blank' } : {})}>
                  {label}
                  {external ? <span className="sr-only"> (opens in a new tab)</span> : null}
                </a>
              </li>
            )
          })}
        </ul>
      </div>
      <p className="page-container site-footer__note">
        This site uses privacy-friendly analytics to understand how visitors use it.
      </p>
    </footer>
  )
}
