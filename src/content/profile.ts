import type { Profile } from '@/types/content'

/**
 * Real content. Hari K — agentic AI developer: builds LLM-powered, agent-based,
 * production AI with a focus on grounding, human-in-the-loop safety, and shipping.
 * (Résumé PDF is a placeholder until provided; download stays wired.)
 */
export const profile: Profile = {
  name: 'Hari K',
  initials: 'HK',
  // Distinct identity statements — all agentic-AI framed.
  roles: [
    'Agentic AI Developer',
    'LLM Systems Builder',
    'AI Engineer · Product-Minded',
    'From Prompt to Production',
  ],
  tagline: 'I build agentic AI systems that reason, stay grounded, and ship.',
  location: 'India',
  social: {
    github: 'https://github.com/HXRIkumar',
    linkedin: 'https://www.linkedin.com/in/hari-k-83569a31b/',
    email: 'hari.dharmaraj18@gmail.com',
    phone: '+91 74186 92770',
    resumeUrl: '/hari-k-resume.pdf', // placeholder PDF — download stays wired
  },
  shortBio:
    'Agentic AI developer building LLM-powered, agent-based production systems — LangGraph orchestration, grounded generation, and human-in-the-loop safety.',
  longBio: [
    'I build agentic AI — systems where an LLM reasons over real data, decides what to do, and acts, with a human in the loop and guardrails that keep it honest. My work lives at the seam between AI and product: provider-agnostic LLM interfaces, LangGraph agent orchestration, grounded generation that refuses to hallucinate, and the unglamorous engineering — queues, idempotency, attribution — that makes AI actually ship. I care less about model demos and more about AI that holds up in production.',
    'Alongside the projects, I publish open source — including retail-rfm, a zero-dependency, type-safe library for RFM scoring, segmentation, and loyalty analytics with 95%+ test coverage.',
  ],
  // Editorial About — a focus list + a technologies row (not big cards).
  currentFocus: [
    'Agentic AI & LLM orchestration (LangGraph)',
    'Grounded / anti-hallucination systems',
    'Human-in-the-loop product design',
    'Production AI engineering',
  ],
  selectedTech: [
    'LangGraph',
    'LLM tool-calling',
    'RAG',
    'OpenAI',
    'Groq',
    'Gemini',
    'TypeScript',
    'Python',
    'Next.js',
    'FastAPI',
    'PostgreSQL',
    'Zod',
  ],
  openSource: {
    label: 'retail-rfm',
    description: 'type-safe RFM scoring & loyalty analytics on npm — 95%+ coverage, zero deps',
    href: 'https://github.com/HXRIkumar/retail-rfm',
  },
  focusAreas: [
    {
      title: 'Agentic Orchestration',
      description:
        'Multi-agent systems with LangGraph: observe → reason → act loops, tool-calling, and bounded, auditable agent behaviour.',
      icon: 'Workflow',
    },
    {
      title: 'Grounded & Honest AI',
      description:
        'Systems that refuse to fabricate: content gates, evidence-grounded extraction, and every number traceable to its source.',
      icon: 'BrainCircuit',
    },
    {
      title: 'AI Product Engineering',
      description:
        'Provider-agnostic LLM interfaces, human-in-the-loop guardrails, and the delivery/attribution plumbing that turns a model into a product.',
      icon: 'Boxes',
    },
    {
      title: 'Full-Stack Delivery',
      description:
        'Next.js + FastAPI, real-time pipelines, queues and idempotency — shipped and deployed, not just prototyped.',
      icon: 'FlaskConical',
    },
  ],
  interests: [
    'Agentic AI',
    'LLM tool-calling',
    'Retrieval & grounding',
    'Human-in-the-loop',
    'Provider-agnostic design',
    'AI safety by architecture',
  ],
  currentWork:
    'Building agentic AI in production — LangGraph orchestration, grounded generation, and human-in-the-loop systems: Loop, TalentGraph AI, AURA, and RetailIQ.',
}
