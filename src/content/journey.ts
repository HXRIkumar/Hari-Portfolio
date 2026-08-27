import type { JourneyStage } from '@/types/content'

/** The 2023 → 2026 narrative below the MacBook section. */
export const journey: JourneyStage[] = [
  {
    year: '2023',
    title: 'Foundations',
    body: 'Learned how software actually works — algorithms, data structures, and the engineering fundamentals underneath everything.',
    highlights: ['CS fundamentals', 'Data structures', 'Engineering basics'],
  },
  {
    year: '2024',
    title: 'Applied ML',
    body: 'Built and evaluated machine-learning models, and started caring about what makes them actually useful, not just accurate.',
    highlights: ['ML models', 'Honest evaluation', 'Useful > accurate'],
  },
  {
    year: '2025',
    title: 'Products',
    body: 'Shifted from models to products — hackathons, shipping real interfaces, and learning to build things people use.',
    highlights: ['Hackathons', 'Shipping interfaces', 'Product thinking'],
  },
  {
    year: '2026',
    title: 'Agentic AI in Production',
    body: 'Building agentic AI systems — LangGraph orchestration, grounded generation, human-in-the-loop — and shipping them: Loop, TalentGraph AI, AURA, RetailIQ.',
    highlights: ['LangGraph orchestration', 'Grounded generation', 'Human-in-the-loop'],
  },
]
