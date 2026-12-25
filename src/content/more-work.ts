/** Smaller AI projects and the skills map. Every skill is used in the work on this site. */

export interface SideProject {
  title: string
  kind: string
  summary: string
  /** One measured result, quoted from the repo's own results file. */
  metric: { value: string; label: string }
  /** Small print that must sit next to the result. */
  note?: string
  stack: string[]
  href: string
  /** Source repo, when `href` is an inside page. */
  code?: string
}

export const sideProjects: SideProject[] = [
  {
    title: 'Second Pass',
    kind: 'Tax-invoice repair agent',
    summary: 'Fixes rejected tax invoices, and writes no value it cannot prove.',
    // results/exam/final-full-c571661.json and final-plain-c571661.json: 248 unseen synthetic invoices, run once.
    metric: {
      value: '230 of 248',
      label: 'rejected invoices it had not seen fixed, with no false value written. A plain AI agent on the same model fixed 97 and wrote 16 false values.',
    },
    note: 'Test data is synthetic, built on the real UAE e-invoice rules.',
    stack: ['Java 25', 'Saxon-HE', 'SQLite', 'gpt-6-luna'],
    href: '/work/second-pass',
    code: 'https://github.com/HXRIkumar/secondpass',
  },
  {
    title: 'LeadScout',
    kind: 'Grounded extraction · CLI',
    summary:
      'Turns public company pages into cited research briefs, and drops any claim it cannot quote from the fetched page.',
    // eval/RESULTS.md: 26 hand-labelled pages; tuned on the same pages, so optimistic.
    metric: { value: '92.3%', label: 'extraction precision on 26 labelled pages, up from 10.5%' },
    stack: ['Python', 'SQLite', 'BM25', 'pytest'],
    href: '/work/leadscout',
  },
  {
    title: 'AETHER',
    kind: 'Computer vision · benchmarking',
    summary:
      'Adaptive video inference: runs the detector only on tiles that motion and track uncertainty point to, with an audit command that recomputes every metric.',
    // runs/comparison.csv, Tesla T4: 1,300 → 452 calls; 4.99 → 8.47 FPS; IDF1 62.4% → 62.1%.
    metric: { value: '~65%', label: 'fewer detector calls than exhaustive tiling, at similar tracking accuracy' },
    stack: ['Python', 'YOLO11', 'Object tracking', 'Tesla T4'],
    href: 'https://github.com/HXRIkumar/AETHER',
  },
]

export interface SkillGroup {
  label: string
  items: string[]
}

export const skillGroups: SkillGroup[] = [
  {
    label: 'AI engineering',
    items: ['LLM apps', 'Agents & tool calling', 'Fine-tuning open models', 'Human-in-the-loop', 'RAG', 'LangGraph', 'Evals (Promptfoo)',
      'Tracing (Langfuse, OpenTelemetry)', 'MCP', 'Claude Code agents', 'PyTorch', 'OpenCV', 'Hugging Face'],
  },
  {
    label: 'Production delivery',
    items: ['Customer integrations', 'POS · SFTP · webhook pipelines', 'Production RCAs', 'On-call', 'Rollback-safe releases',
      'Privacy & consent tooling'],
  },
  {
    label: 'Backend & frontend',
    items: ['Python', 'FastAPI', 'Django / DRF', 'Celery', 'Java', 'Spring Boot', 'Node.js', 'Express', 'TypeScript',
      'React', 'Next.js', 'Vite'],
  },
  {
    label: 'Data & infrastructure',
    items: ['MySQL', 'PostgreSQL', 'Redis', 'MongoDB', 'StarRocks', 'Redshift', 'RabbitMQ', 'Docker', 'Kubernetes (EKS)',
      'AWS', 'GCP (Cloud Run, Vertex AI)', 'Terraform', 'Jenkins', 'GitHub Actions'],
  },
  {
    label: 'Analytics',
    items: ['SQL', 'Power BI (DAX, Power Query)', 'Tableau', 'Excel'],
  },
]
