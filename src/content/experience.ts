import type { Education, Role } from './types'

/** Newest first. Numbers here must also appear in the résumé PDF. */
export const roles: Role[] = [
  {
    org: 'Xeno',
    role: 'Forward Deployed Engineer Intern',
    start: 'Jul 2026',
    end: 'Dec 2026',
    place: 'New Delhi',
    summary:
      'Shipped client integrations and loyalty microsites for retail brands, about 177 PRs across 12 repositories, and fixed a race condition with Redis locks tested under 100 concurrent operations.',
    points: [
      'I shipped loyalty microsites and customer-data integrations for retail clients (POS migrations, SFTP ingestion, webhook and upload pipelines): about 177 PRs across 12 repositories.',
      'I fixed a race condition that created duplicate product hierarchies with Redis distributed locks, verified under 100 concurrent operations. I shipped a call-consent channel across a 13-file Java subsystem with 5 zero-downtime schema migrations. I built LLM agents for read-only data investigations and ran SQL root-cause analyses on the data-health on-call.',
    ],
  },
  {
    org: 'TalbotIQ',
    role: 'Software Engineering Intern (AI / Full-Stack)',
    start: 'May 2026',
    end: 'Nov 2026',
    place: 'Remote',
    summary: 'Owned an AI-assisted performance review platform, from client requirements to deployment on GCP Cloud Run.',
    points: [
      'I owned an AI-assisted performance review platform, from client requirements to deployment on GCP Cloud Run. Every AI output waits for a person to approve it and goes to an insert-only audit log. All 39 replay-eval cases stayed in scope, and 18 of 18 pre-deployment checks passed, including a prompt-injection role override.',
    ],
  },
  {
    org: 'Apollo Tyres',
    role: 'R&D Intern',
    start: 'Apr 2026',
    end: 'Oct 2026',
    place: 'Chennai',
    summary: 'Built a CAD workbench in Python for designing and tuning tyre tread patterns.',
    points: [
      'I built a CAD workbench in Python (FastAPI, ezdxf, Shapely) for designing and tuning tyre tread patterns.',
    ],
  },
  {
    org: 'Tata Electronics',
    role: 'Data Analyst Intern',
    start: 'Dec 2025',
    end: 'Jan 2026',
    place: 'Hosur',
    summary: 'Automated the weekly procurement report and built Tableau and Power BI dashboards.',
    points: ['I automated the weekly procurement report in Python and built Tableau and Power BI dashboards.'],
  },
]

export const education: Education = {
  school: 'SRM Institute of Science and Technology',
  degree: 'B.Tech Computer Science and Engineering',
  start: '2023',
  end: '2027',
  place: 'Chennai',
}

/** "Jul 2026 – Dec 2026", with an en dash. */
export function period(item: { start: string; end: string }): string {
  return `${item.start} – ${item.end}`
}
