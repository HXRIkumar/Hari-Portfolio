/** Smaller AI projects and the skills map. Every skill is used in the work on this site. */

export interface SideProject {
  title: string
  kind: string
  summary: string
  stack: string[]
  href: string
}

export const sideProjects: SideProject[] = [
  {
    title: 'AURA',
    kind: 'Research · LLM reliability',
    summary:
      'Can LLMs make reliable data-preprocessing decisions? An agentic framework that tests information sufficiency and scores the model against an oracle, without exposing raw data.',
    stack: ['Python', 'LangGraph', 'LLMs'],
    href: 'https://github.com/HXRIkumar/AURA-A-Privacy-Preserving-Agentic-Framework-for-LLM-Guided-Autonomous-Data-Preprocessing',
  },
  {
    title: 'Smart Resume Analyser',
    kind: 'Multi-agent platform',
    summary: 'Multi-agent résumé analysis: specialised agents parse, score and explain a résumé against a role.',
    stack: ['Python', 'FastAPI', 'LangGraph', 'React'],
    href: 'https://github.com/HXRIkumar/Smart-Resume-Analyzer-AI-Powered-Multi-Agent-Platform',
  },
  {
    title: 'TalkSense',
    kind: 'NLP moderation · HackPick finalist',
    summary:
      'Context-aware hate-speech and sarcasm moderation combining a RoBERTa classifier with an LLM. Top 30 of 800+ teams at HackPick.',
    stack: ['Python', 'RoBERTa', 'LLMs'],
    href: 'https://github.com/HXRIkumar/TalkSense',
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
