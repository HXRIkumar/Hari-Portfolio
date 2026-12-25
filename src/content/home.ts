/** Home-page copy. Project cards come from featured.ts; side projects from more-work.ts. */

export const hero = {
  label: 'AI Engineer',
  claim: 'I ship LLM features and customer integrations to production.',
  sub: 'I fine-tune my AI models, run my AI agents in production, and own delivery end to end for 10+ retail brands.',
  primary: { label: 'See the work', href: '#work' },
  secondary: { label: 'Email me' },
}

export const workSection = {
  title: 'Work',
  sub: 'Six things I built. Each one has a result you can check.',
  howItWorks: 'How it works',
  readMore: 'Read more',
}

export interface ExperienceRow {
  org: string
  place?: string
  /** The real role title, set small. */
  role: string
  when: string
  logo: string
  line?: string
  tags?: string[]
  href?: string
}

// From Hari's career context (Dec 2026). Most recent first.
export const experience: ExperienceRow[] = [
  {
    org: 'Xeno',
    role: 'Forward Deployed Engineer Intern',
    when: 'Jul – Dec 2026',
    logo: 'xeno',
    line: 'Shipped loyalty microsites, data pipelines and privacy tooling to production for 10+ retail brands. About 177 pull requests across 12 repositories, each production change with a rollback script.',
    tags: ['Production integrations', 'Data pipelines', 'Claude Code agents'],
    href: '/case-studies/xeno',
  },
  {
    org: 'TalbotIQ',
    place: 'Malaysia',
    role: 'Software Engineering Intern · AI / Full-Stack',
    when: 'May – Nov 2026',
    logo: 'talbotiq',
    line: 'Owned Axiom end to end: AI-assisted performance reviews, in production. The AI drafts, a person approves, every output is checked and logged.',
    tags: ['Django REST', 'Celery', 'React', 'GCP'],
  },
  {
    org: 'Apollo Tyres',
    role: 'R&D industry project',
    when: 'Apr – Oct 2026',
    logo: 'apollo-tyres',
    line: 'Built a browser workbench that tunes tyre tread drawings. The team estimates it cuts tuning from 11–15 hours to about 15 minutes per concept.',
    tags: ['FastAPI', 'Python', '2,360 automated tests'],
    href: '/case-studies/apollo-tyres',
  },
  {
    org: 'Tata Electronics',
    place: 'Hosur',
    role: 'Data Analyst Intern',
    when: 'Dec 2025 – Jan 2026',
    logo: 'tata',
    // TODO(hari): one line about the Tata Electronics work
  },
]

export const education = {
  org: 'SRM Institute of Science and Technology',
  line: 'B.Tech Computer Science · CGPA 9.08',
  when: '2023 – 2027',
  logo: 'srm',
}

export const moreWorkSection = { title: 'More work' }

/** One calm line, AI first. Every item is in skillGroups (more-work.ts). */
export const skillsLine = ['LLM agents', 'Fine-tuning open models', 'Evals', 'RAG', 'Python', 'TypeScript', 'FastAPI',
  'Django', 'React / Next.js', 'GCP', 'AWS', 'Kubernetes']

export const skillsSection = { title: 'Skills' }

export const openSourceSection = { title: 'Open source' }

export const contact = {
  title: 'Hiring an AI or LLM engineer?',
  line: 'Email is the fastest way to reach me.',
  primary: 'Email me',
}

export const footerLine = 'Hari K · AI Engineer · Chennai'
