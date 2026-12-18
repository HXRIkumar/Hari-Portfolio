/** Smaller AI projects and the skills map. Every skill is used in the work on this site. */

export interface SideProject {
  title: string
  kind: string
  summary: string
  /** One measured result, quoted from the repo's own results file. */
  metric: { value: string; label: string }
  stack: string[]
  href: string
}

export const sideProjects: SideProject[] = [
  {
    title: 'AgentProof',
    kind: 'RAG · evals',
    summary:
      'Cited support-reply drafts from versioned docs: hybrid retrieval, a typed LLM draft, exact-quote checks, a critic and human review.',
    // reports/ANSWER_FINDINGS.md: 64-case suite, independent offline auditor.
    metric: { value: '+18.8 pts', label: 'correct answers, 38/64 → 50/64 (95% CI +9.4 to +29.7)' },
    stack: ['Python', 'FastAPI', 'sentence-transformers', 'BM25', 'MLX', 'React'],
    href: 'https://github.com/HXRIkumar/AgentProof',
  },
  {
    title: 'LeadScout',
    kind: 'Grounded extraction · CLI',
    summary:
      'Turns public company pages into cited research briefs, and drops any claim it cannot quote from the fetched page.',
    // eval/RESULTS.md: 26 hand-labelled pages; tuned on the same pages, so optimistic.
    metric: { value: '92.3%', label: 'extraction precision on 26 labelled pages, up from 10.5%' },
    stack: ['Python', 'SQLite', 'BM25', 'pytest'],
    href: 'https://github.com/HXRIkumar/Leadscout',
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
    items: ['LLM apps', 'Agents & tool calling', 'Human-in-the-loop', 'RAG', 'LangGraph', 'Evals (Promptfoo)',
      'Tracing (Langfuse, OpenTelemetry)', 'MCP', 'Claude Code agents', 'PyTorch', 'OpenCV', 'Hugging Face'],
  },
  {
    label: 'Forward deployed',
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
