import type { ResumeData } from '@/types/content'

/**
 * PLACEHOLDER CONTENT — realistic stand-in résumé data. Hari to replace with
 * real dates, institutions, and achievements. The downloadable PDF lives at
 * public/hari-k-resume.pdf (placeholder until the real one is added).
 */
export const resume: ResumeData = {
  education: [
    {
      org: 'University (Placeholder)',
      role: 'B.Tech, Computer Science',
      type: 'education',
      start: '2021',
      end: '2025',
      location: 'India',
      summary:
        'Computer science foundations with a focus on machine learning, algorithms, and software engineering.',
      highlights: [
        'Specialized coursework in ML, data structures, and systems',
        'Built ML projects and led student technical initiatives',
      ],
    },
  ],
  experience: [
    {
      org: 'Talbotiq',
      role: 'AI / Product Engineer',
      type: 'full-time',
      start: '2026',
      end: 'Present',
      location: 'Remote / India',
      summary:
        'Building AI-driven inventory and operations intelligence into a property management platform.',
      highlights: [
        'Designed forecasting and anomaly-detection pipelines on operational data',
        'Built a retrieval-grounded in-app assistant behind a swappable provider interface',
        'Shipped ML features inside the existing product UI for zero-friction adoption',
      ],
      stack: ['Next.js', 'TypeScript', 'Python', 'FastAPI', 'PostgreSQL'],
    },
  ],
  internships: [
    {
      org: 'Apollo Tyres',
      role: 'Software Engineering Intern',
      type: 'internship',
      start: '2025',
      end: '2026',
      location: 'India',
      summary:
        'Built CAD automation tooling for the tyre-design workflow.',
      highlights: [
        'Automated parametric geometry generation and validation',
        'Cut variant drafting from hours to minutes',
      ],
      stack: ['Python', 'CAD scripting', 'Automation'],
    },
    {
      org: 'ML Research (Placeholder)',
      role: 'Machine Learning Intern',
      type: 'internship',
      start: '2024',
      end: '2024',
      location: 'India',
      summary:
        'Applied ML projects across tabular, NLP, and vision tasks with honest evaluation.',
      highlights: [
        'Built and evaluated 10+ focused ML experiments',
        'Standardized reproducible pipelines and reporting',
      ],
      stack: ['Python', 'PyTorch', 'scikit-learn'],
    },
  ],
  certifications: [
    { name: 'Machine Learning Specialization', issuer: 'Coursera (Placeholder)', year: '2024' },
    { name: 'Deep Learning', issuer: 'Placeholder', year: '2024' },
  ],
  skills: [
    {
      category: 'Languages',
      skills: ['TypeScript', 'Python', 'JavaScript', 'SQL'],
    },
    {
      category: 'AI / ML',
      skills: ['PyTorch', 'scikit-learn', 'Pandas', 'NumPy', 'RAG', 'Prompt design', 'LLMs'],
    },
    {
      category: 'Web & Product',
      skills: ['Next.js', 'React', 'Node.js', 'FastAPI', 'Tailwind CSS'],
    },
    {
      category: 'Data & Infra',
      skills: ['PostgreSQL', 'Docker', 'Vercel', 'Git'],
    },
  ],
  achievements: [
    'Shipped production AI features at Talbotiq',
    'Built CAD automation adopted by a tyre-design team',
    'Hackathon participant and product builder (2025)',
    '10+ applied ML projects with reproducible write-ups',
  ],
}
