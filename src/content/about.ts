/** About page copy. One string per paragraph. */
export const about = {
  intro: [
    "I'm Hari, a final-year B.Tech computer science student at SRM in Chennai. I build LLM agents and the evals that tell me if they work.",
    'I started with classic ML. Then I saw what agents could do and moved to them. Over the last year I did four internships and shipped code that real customers use.',
    'I fine-tune small open models with LoRA. For Switchboard, my support agent, I fine-tuned Qwen3.5-4B on an NVIDIA A100. I am looking for a full-time AI engineer role.',
  ],
  howIWork: [
    'Before I change old code, I find out why it was built that way.',
    "I don't assume. If I'm not sure, I ask for proof, from people and from AI tools.",
    'I ask why a feature is needed. Clients often ask for one thing and need another.',
  ],
  seo: {
    title: 'About',
    description:
      'AI engineer in Chennai, in the final year of computer science at SRM. Four internships, LLM agents, evals and LoRA fine-tuning. Looking for a full-time AI engineer role.',
  },
} as const
