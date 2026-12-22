/** About copy, used on the home page and /about. One string per paragraph. */
export const about = {
  /** The short version on the home page. */
  home: "I'm Hari, an AI engineer in Chennai. I build LLM agents, measure each one against a baseline, and fine-tune open models with LoRA and reinforcement learning. I've interned at four companies, most recently as a forward deployed engineer at Xeno.",
  intro: [
    "I'm Hari, an AI engineer in Chennai. I finish my B.Tech in computer science at SRM in 2027.",
    'I build LLM agents that take actions, and I fine-tune open models with LoRA and reinforcement learning. Every result I publish sits next to a baseline and links to the file it came from.',
    'Over the last year I interned at four companies. Most recently I was a forward deployed engineer intern at Xeno, where I shipped client integrations and loyalty microsites for retail brands: about 177 PRs across 12 repositories.',
    "I'm looking for a full-time AI engineering role.",
  ],
  howIWork: [
    'Before I change old code, I find out why it was built that way.',
    'I ask why a feature is needed. Clients often ask for one thing and need another.',
    "I write the targets and the baseline down before the first run. When I've tuned on a set, I say so next to the number.",
    "I don't assume. When I'm not sure, I ask for proof before I change anything.",
  ],
  seo: {
    title: 'About',
    description:
      'AI engineer in Chennai who builds LLM agents and fine-tunes open models. B.Tech CSE at SRM, 2027, open to full-time AI engineering roles.',
  },
} as const
