/** About copy, used on the home page and /about. One string per paragraph. */
export const about = {
  intro: [
    "I'm Hari, an AI engineer in Chennai. I finish my B.Tech in computer science at SRM in 2027.",
    'I build LLM agents that take actions, and I fine-tune small open models with LoRA and reinforcement learning. Each project starts with the eval. I write the targets and fix the test split before the first run.',
    'Over the last year I interned at four companies. Most recently I was a forward deployed engineer intern at Xeno, working between retail clients and the engineering team.',
    "I'm looking for a full-time AI engineering role.",
  ],
  howIWork: [
    'Before I change old code, I find out why it was built that way.',
    'I ask why a feature is needed. Clients often ask for one thing and need another.',
    'I write the targets and the baseline down before the first run, and I run the test set once.',
    "I don't assume. When I'm not sure, I ask for proof, from people and from coding agents.",
  ],
  seo: {
    title: 'About',
    description:
      'AI engineer in Chennai who builds LLM agents and fine-tunes open models. B.Tech CSE at SRM, 2027, open to full-time AI engineering roles.',
  },
} as const
