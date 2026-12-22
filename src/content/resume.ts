/** Text that only the résumé uses. Roles, projects and contributions come from their own files. */

export interface SkillGroup {
  group: string
  items: string[]
}

export const resume = {
  seo: {
    title: 'Résumé',
    description:
      'Résumé of Hari K, AI engineer. B.Tech CSE at SRM, 2027. Internships at Xeno, TalbotIQ, Apollo Tyres and Tata Electronics.',
  },
  /** Two sentences under the name. */
  summary:
    'I build LLM agents that take actions and fine-tune the open models behind them, with LoRA and reinforcement learning. Final-year B.Tech CSE at SRM, Chennai, open to full-time AI engineering roles from 2027.',
  /** Only tools that appear in my repos or my résumé. */
  skills: [
    { group: 'Languages', items: ['Python', 'TypeScript', 'Go', 'Java', 'SQL'] },
    {
      group: 'AI and agents',
      items: [
        'LangGraph',
        'MCP',
        'tool calling',
        'RAG',
        'evals (Promptfoo, LLM judges)',
        'LoRA fine-tuning',
        'GRPO',
        'PyTorch',
        'scikit-learn',
        'Langfuse',
      ],
    },
    {
      group: 'Backend',
      items: ['FastAPI', 'Django REST', 'Node.js', 'Next.js', 'React', 'Kafka', 'RabbitMQ', 'Celery', 'gRPC', 'WebSockets'],
    },
    {
      group: 'Data and cloud',
      items: [
        'PostgreSQL',
        'MySQL',
        'MongoDB',
        'Redis',
        'Docker',
        'Kubernetes',
        'AWS',
        'GCP Cloud Run',
        'GitHub Actions',
        'OpenTelemetry',
      ],
    },
  ] satisfies SkillGroup[],
}
