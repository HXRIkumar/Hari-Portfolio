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
    kind: 'Retrieval and evals',
    summary:
      'Drafts support replies from versioned docs, with an exact quote behind every claim.',
    // reports/ANSWER_FINDINGS.md: 64-case suite, independent offline auditor.
    metric: { value: '+18.8 pts', label: 'correct answers, 38/64 → 50/64 (95% CI +9.4 to +29.7)' },
    stack: ['Python', 'FastAPI', 'sentence-transformers', 'BM25', 'MLX', 'React'],
    href: '/work/agentproof',
  },
  {
    title: 'CHECKMATE',
    kind: 'Computer vision',
    summary:
      'One camera over a packing table spots an item going into the wrong customer’s bag, even when every barcode scan matches.',
    // case-studies.ts › checkmate: generated scenarios only, no real packing sessions yet.
    metric: { value: '9 of 9', label: 'simulated scenarios right, against 5 of 9 using position alone' },
    stack: ['Python', 'OpenCV', 'PyTorch', 'DINOv2'],
    href: '/case-studies/checkmate',
  },
  {
    title: 'AETHER',
    kind: 'Computer vision',
    summary:
      'Runs an object detector only on the parts of a video frame where something is likely to have changed.',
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
    label: 'AI and LLMs',
    items: ['LLM agents and tool calling', 'LangGraph', 'MCP', 'retrieval (RAG)', 'evals with Promptfoo and LLM judges',
      'tracing with Langfuse and OpenTelemetry', 'OpenAI, Anthropic and Gemini APIs', 'PyTorch', 'OpenCV'],
  },
  {
    label: 'Backend and web',
    items: ['Python', 'FastAPI', 'Django', 'Celery', 'TypeScript', 'Node.js', 'Next.js', 'React', 'Java', 'Go', 'RabbitMQ', 'WebSockets'],
  },
  {
    label: 'Data and cloud',
    items: ['PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Redshift', 'StarRocks', 'Docker', 'AWS', 'Google Cloud', 'GitHub Actions'],
  },
]
