/** Site-wide identity, links and navigation. */

export const siteConfig = {
  name: 'Hari K',
  title: 'Hari K, AI Engineer',
  jobTitle: 'AI Engineer',
  description:
    'Hari K, AI engineer in Chennai. I build LLM agents and their evals. My support agent solves 83.2% of unseen τ²-bench tasks; a single agent solves 70.0%.',
  /** Canonical origin. NEXT_PUBLIC_SITE_URL overrides it (read at build time). */
  url: (process.env.NEXT_PUBLIC_SITE_URL || 'https://hxri.dev').replace(/\/$/, ''),
  locale: 'en_IN',
  location: 'Chennai, India',
  email: 'hari.dharmaraj18@gmail.com',
  github: 'https://github.com/HXRIkumar',
  linkedin: 'https://www.linkedin.com/in/hari-k-83569a31b/',
  sourceRepo: 'https://github.com/HXRIkumar/Hari-Portfolio',
  /** Web copy of the résumé. It must never contain the phone number. */
  resumePdf: '/Hari-K-Resume.pdf',
} as const

export interface NavItem {
  label: string
  href: string
  /** Shown on phones too. The phone header keeps only Work, Résumé and the toggle. */
  onPhone: boolean
}

export const nav: NavItem[] = [
  { label: 'Work', href: '/work', onPhone: true },
  { label: 'About', href: '/about', onPhone: false },
  { label: 'Résumé', href: '/resume', onPhone: true },
]
