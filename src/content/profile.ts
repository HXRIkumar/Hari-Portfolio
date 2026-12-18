import type { Profile } from '@/types/content'

/** Public-safe portfolio identity. Employer/client names and private contact details
 * stay out of this layer until Hari approves the exact wording and publication. */
export const profile: Profile = {
  name: 'Hari K',
  initials: 'HK',
  roles: [
    'AI & Forward Deployed Engineer',
    'Software Developer & AI Engineer',
    'Full-stack Product Engineer',
    'AI & Agent Systems Builder',
    'Backend & Integration Engineer',
  ],
  tagline: 'I ship LLM features and customer integrations to production.',
  location: 'India',
  social: {
    github: 'https://github.com/HXRIkumar',
    linkedin: 'https://www.linkedin.com/in/hari-k-83569a31b/',
    email: 'hari.dharmaraj18@gmail.com',
  },
  shortBio:
    'AI and Forward Deployed Engineer: shipped grounded, human-approved LLM features at TalbotIQ and production integrations as an FDE intern at Xeno. Final-year computer science at SRM, open to full-time roles.',
  longBio: [
    'I turn business requirements into working software: real-time applications, AI products, internal tools and integrations. My experience spans end-to-end product delivery across three organisations, from stakeholder discovery and stack selection to implementation, testing and handover.',
    'I work across modern frontend, backend, data and AI systems. The stack changes with the problem; the constant is a clear delivery path, inspectable evidence and an honest account of the limits.',
  ],
  // Editorial About — a focus list + a technologies row (not big cards).
  currentFocus: [
    'Full-stack product delivery',
    'AI and agent systems',
    'APIs and business integrations',
    'Reliable data and backend systems',
  ],
  selectedTech: [
    'TypeScript',
    'Python',
    'Go',
    'Java',
    'Next.js',
    'React',
    'FastAPI',
    'Node.js',
    'PostgreSQL',
    'MongoDB',
    'Redis',
    'Docker',
  ],
  openSource: {
    label: 'retail-rfm',
    description: 'type-safe RFM scoring and loyalty analytics with a zero-dependency core',
    href: 'https://github.com/HXRIkumar/retail-rfm',
  },
  focusAreas: [
    {
      title: 'Full-stack Product Delivery',
      description:
        'From requirements and UX through APIs, data models, testing, deployment and handover.',
      icon: 'Workflow',
    },
    {
      title: 'AI & Agent Systems',
      description:
        'Grounded outputs, bounded tools, explainable scoring and human approval where mistakes matter.',
      icon: 'BrainCircuit',
    },
    {
      title: 'APIs & Integrations',
      description:
        'Clear contracts, provider adapters, authentication and workflow automation across business systems.',
      icon: 'Boxes',
    },
    {
      title: 'Reliable Data & Backends',
      description:
        'Durable state, queues, duplicate protection, retry behavior and recovery paths that can be tested.',
      icon: 'FlaskConical',
    },
  ],
  interests: [
    'Product engineering',
    'Realtime systems',
    'Grounded AI',
    'Data reliability',
    'Developer tooling',
    'Explainable systems',
  ],
  currentWork:
    'Available for scoped freelance product, AI, integration and backend work.',
}
