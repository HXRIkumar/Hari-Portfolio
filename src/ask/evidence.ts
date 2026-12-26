/**
 * What the Ask box is allowed to know. Every record is already public: the six case studies, the
 * experience section and the skills list. Nothing private belongs in this file.
 *
 * `answer` is the reviewed wording, in the third person, with its test conditions in the same breath.
 * `caveat` travels with the record to the model, so a benchmark never turns into a customer result.
 */
export const EVIDENCE_VERSION = '2026-12-26'

export const PROJECTS = ['switchboard', 'secondpass', 'loop', 'rootline', 'kist', 'checkmate'] as const
export type ProjectSlug = (typeof PROJECTS)[number]
export const SCOPES = ['all', 'projects', 'experience', 'skills', 'about'] as const
export type Scope = (typeof SCOPES)[number]

export type Setting =
  | 'public benchmark'
  | 'recorded chats'
  | 'synthetic data'
  | 'simulated'
  | 'live test system'
  | 'real footage, small demo'
  | 'production'
  | 'team estimate'
  | 'background'

export interface Evidence {
  id: string
  /** Short name shown on the citation. */
  title: string
  scope: Exclude<Scope, 'all'>
  project?: ProjectSlug
  setting: Setting
  /** Dates of the work for a role; the day the record was checked for a result. */
  date: string
  role: string
  answer: string
  metric?: string
  baseline?: string
  sample?: string
  caveat?: string
  /** Words a visitor might use. Phrases are matched whole. */
  aliases: string[]
  /** Good answer to "why hire Hari?", in this order. */
  highlight?: number
  /** Where a citation leads: the case study dialog, or a section of the page. */
  open: `case-${ProjectSlug}` | 'work' | 'about' | 'experience' | 'contact'
  source: string
}

const CHECKED = `checked ${EVIDENCE_VERSION}`
const GH = 'https://github.com/HXRIkumar'

export const EVIDENCE: Evidence[] = [
  {
    id: 'profile',
    title: 'About Hari',
    scope: 'about',
    setting: 'background',
    date: CHECKED,
    role: 'AI engineer, based in Chennai',
    answer:
      'Hari is an AI engineer in Chennai. He builds agents that do the whole job, fine-tunes open models to run beside them, and measures both against a baseline.',
    aliases: ['hire', 'why hire', 'strength', 'strengths', 'best', 'stand out', 'who is', 'who', 'about', 'summary', 'where', 'based', 'location', 'chennai', 'introduce', 'fit'],
    highlight: 1,
    open: 'about',
    source: '#about',
  },
  {
    id: 'switchboard-workflow',
    title: 'Switchboard result',
    scope: 'projects',
    project: 'switchboard',
    setting: 'public benchmark',
    date: CHECKED,
    role: "Hari's project",
    answer:
      'Switchboard, his support agent, solves 83.2% of 100 unseen τ²-bench tasks. A single agent on the same model solves 70.0%.',
    metric: '83.2% of tasks solved',
    baseline: '70.0%, a single agent with the same model and tools',
    sample: '100 unseen τ²-bench tasks, four attempts each',
    caveat:
      'This is the whole support workflow on a public benchmark with a simulated customer. It compares two agents with each other. It is not the fine-tuned model and not a customer deployment.',
    aliases: ['switchboard', 'support', 'support agent', 'customer support', 'customer service', 'benchmark', 'tau bench', 'unseen', 'helpdesk', 'solves', 'result', 'results'],
    highlight: 2,
    open: 'case-switchboard',
    source: `${GH}/switchboard`,
  },
  {
    id: 'switchboard-handoff',
    title: 'Switchboard design',
    scope: 'projects',
    project: 'switchboard',
    setting: 'public benchmark',
    date: CHECKED,
    role: "Hari's project",
    answer:
      'Switchboard cannot hand a customer to a person until a second read of the policy confirms that nothing is left to try. In 40 of 41 failed chats, the rulebook still had steps left.',
    sample: '41 failed chats',
    aliases: ['switchboard', 'hand off', 'handoff', 'hand-off', 'escalate', 'give up', 'human', 'policy', 'rulebook', 'transfer', 'how does switchboard work'],
    open: 'case-switchboard',
    source: `${GH}/switchboard`,
  },
  {
    id: 'switchboard-model',
    title: 'Fine-tuned 2B model',
    scope: 'projects',
    project: 'switchboard',
    setting: 'recorded chats',
    date: CHECKED,
    role: "Hari's fine-tuning work",
    answer:
      'Hari fine-tuned Qwen3.5-2B on 4,000 support chats, on an NVIDIA A100 80 GB. In recorded support chats it handles 65.7% of support actions alone and gets 93.9% of those right. It picks the next support action correctly 83.3% of the time, against 72.0% for GPT-6 Luna.',
    metric: '65.7% of actions handled alone, 93.9% of those right; next action 83.3%',
    baseline: 'GPT-6 Luna, 72.0% on the next action',
    sample: 'recorded support chats',
    caveat:
      'This scores single support actions in recorded chats, not whole tasks. It is a separate evaluation from the 83.2% workflow result.',
    aliases: ['fine tune', 'finetune', 'fine tuning', 'train', 'training', 'trained', 'model', 'qwen', 'lora', 'gpu', 'a100', 'luna', 'gpt', 'small model', 'laptop', 'hugging face', 'open model', 'distillation'],
    open: 'case-switchboard',
    source: 'https://huggingface.co/HariXsumathi/switchboard-2b',
  },
  {
    id: 'secondpass-result',
    title: 'Second Pass result',
    scope: 'projects',
    project: 'secondpass',
    setting: 'synthetic data',
    date: CHECKED,
    role: "Hari's project",
    answer:
      'Second Pass repairs rejected tax invoices. It fixed 230 of 248 unseen rejected invoices and wrote no false value. A plain AI agent with the same model fixed 97 and wrote 16 false values. The invoices are synthetic, built on the real UAE e-invoice rules.',
    metric: '230 of 248 fixed, no false value written',
    baseline: 'plain AI agent, same model: 97 of 248 fixed, 16 false values',
    sample: '248 unseen synthetic invoices',
    caveat: 'Synthetic test data. No customers and no production use.',
    aliases: ['second pass', 'secondpass', 'invoice', 'invoices', 'tax', 'uae', 'e-invoice', 'einvoice', 'finance', 'false value', 'made up', 'hallucination', 'accuracy'],
    open: 'case-secondpass',
    source: `${GH}/secondpass`,
  },
  {
    id: 'secondpass-proof',
    title: 'Second Pass design',
    scope: 'projects',
    project: 'secondpass',
    setting: 'synthetic data',
    date: CHECKED,
    role: "Hari's project",
    answer:
      'Second Pass may write a value only when it can show where the value came from. A separate checker with no AI opens that proof, and what it cannot prove becomes a question for a person.',
    aliases: ['second pass', 'secondpass', 'proof', 'prove', 'checker', 'verify', 'verifier', 'trust', 'making things up', 'make up', 'makes up', 'hallucinate', 'how does second pass work'],
    open: 'case-secondpass',
    source: `${GH}/secondpass`,
  },
  {
    id: 'loop-numbers',
    title: 'Loop result',
    scope: 'projects',
    project: 'loop',
    setting: 'simulated',
    date: CHECKED,
    role: "Hari's project",
    answer:
      'Loop, his marketing agent, made up 0 of 953 numbers in its final answers across 126 test runs on the live model. A checker caught 11 made-up numbers in 2 draft answers before anyone saw them. The brand, its customers and the channels are simulated.',
    metric: '0 of 953 numbers made up',
    baseline: "11 made-up numbers in the model's own drafts",
    sample: '126 runs: 42 cases, three runs each',
    caveat: 'The agent was improved against these same 42 cases. The shop data is simulated.',
    aliases: ['loop', 'loopwise', 'marketing', 'campaign', 'campaigns', 'crm', 'numbers', 'made up', 'make up', 'makes up', 'making things up', 'invent', 'hallucinate', 'hallucination', 'accuracy', 'trust'],
    open: 'case-loop',
    source: `${GH}/loopwise`,
  },
  {
    id: 'loop-approval',
    title: 'Loop design',
    scope: 'projects',
    project: 'loop',
    setting: 'simulated',
    date: CHECKED,
    role: "Hari's project",
    answer:
      'Loop reads the customer data and proposes one campaign. It has no tool that sends anything, and a person approves every send. A request costs about $0.002.',
    metric: '$0.0019 per request on average; p50 3.54 s, p95 10.54 s',
    aliases: ['loop', 'loopwise', 'approve', 'approval', 'human in the loop', 'cost', 'costs', 'price per request', 'latency', 'speed', 'how does loop work'],
    open: 'case-loop',
    source: `${GH}/loopwise`,
  },
  {
    id: 'rootline-repair',
    title: 'Rootline result',
    scope: 'projects',
    project: 'rootline',
    setting: 'live test system',
    date: CHECKED,
    role: "Hari's project",
    answer:
      'Rootline finds the change that broke a system, shows the evidence and proposes undoing it. A person approves the fix, and it is taken back if it does not help. It repaired 4 of 4 breakdowns in live tests on a 12-service test shop.',
    metric: '4 of 4 breakdowns repaired',
    sample: '4 live tests on a 12-service test shop',
    caveat: 'A small number of tests, on a test shop and not a customer system.',
    aliases: ['rootline', 'incident', 'incidents', 'outage', 'outages', 'breakdown', 'alert', 'alerts', 'kubernetes', 'devops', 'sre', 'rollback', 'undo', 'root cause'],
    open: 'case-rootline',
    source: `${GH}/rootline`,
  },
  {
    id: 'kist-calls',
    title: 'Kist result',
    scope: 'projects',
    project: 'kist',
    setting: 'simulated',
    date: CHECKED,
    role: "Hari's project",
    answer:
      'Kist is a voice agent for loan calls that checks who picked up before it says a word about money. It handled 98% of 50 simulated call scenarios correctly. A prompt-only agent handled 78%. It works in English and Hinglish.',
    metric: '98% of call scenarios handled correctly',
    baseline: '78%, a prompt-only agent',
    sample: '50 simulated call scenarios',
    caveat: 'Simulated calls, not calls to real borrowers.',
    aliases: ['kist', 'voice', 'voice agent', 'call', 'calls', 'loan', 'loans', 'debt', 'borrower', 'borrowers', 'privacy', 'hinglish', 'phone calls', 'collections'],
    open: 'case-kist',
    source: `${GH}/kist`,
  },
  {
    id: 'checkmate-placements',
    title: 'CHECKMATE result',
    scope: 'projects',
    project: 'checkmate',
    setting: 'real footage, small demo',
    date: CHECKED,
    role: "Hari's project",
    answer:
      'CHECKMATE watches a packing table with an overhead camera and raises an alarm when an item lands in the wrong box. It caught 3 of 3 wrong-box placements on real phone footage. Scan counts alone caught 0. The alarm comes in under half a second.',
    metric: '3 of 3 wrong-box placements caught',
    baseline: 'scan counts alone: 0 of 3',
    sample: '3 placements on phone footage',
    caveat: 'A small demonstration. The footage is real; the orders and scans are simulated.',
    aliases: ['checkmate', 'camera', 'vision', 'computer vision', 'warehouse', 'packing', 'box', 'boxes', 'scanner', 'footage'],
    open: 'case-checkmate',
    source: `${GH}/checkmate`,
  },
  {
    id: 'xeno',
    title: 'Xeno, production work',
    scope: 'experience',
    setting: 'production',
    date: 'Jul – Dec 2026',
    role: 'Forward Deployed Engineer Intern',
    answer:
      'At Xeno, Hari shipped loyalty microsites, data pipelines and privacy tooling to production for 10+ retail brands. That is about 177 pull requests across 12 repositories, each production change with a rollback script.',
    metric: 'about 177 pull requests across 12 repositories',
    caveat: 'Client names are not published.',
    aliases: ['xeno', 'production', 'shipped', 'ship', 'deploy', 'deployed', 'client', 'clients', 'brand', 'brands', 'retail', 'forward deployed', 'fde', 'real world', 'customers', 'work experience', 'experience', 'worked', 'jobs'],
    highlight: 3,
    open: 'experience',
    source: '#experience',
  },
  {
    id: 'talbotiq',
    title: 'TalbotIQ, production work',
    scope: 'experience',
    setting: 'production',
    date: 'May – Nov 2026',
    role: 'Software Engineering Intern, AI / Full-Stack',
    answer:
      'At TalbotIQ, he owned Axiom end to end: AI-assisted performance reviews, in production. The AI drafts, a person approves, and every output is checked and logged.',
    caveat: 'Usage numbers are not published.',
    aliases: ['talbotiq', 'talbotic', 'axiom', 'performance review', 'performance reviews', 'production', 'shipped', 'ship', 'owned', 'full stack', 'work experience', 'experience', 'worked', 'jobs'],
    open: 'experience',
    source: '#experience',
  },
  {
    id: 'apollo-tyres',
    title: 'Apollo Tyres, R&D project',
    scope: 'experience',
    setting: 'team estimate',
    date: 'Apr – Oct 2026',
    role: 'R&D industry project',
    answer:
      'At Apollo Tyres, he built a browser workbench that tunes tyre tread drawings, with 2,360 automated tests. The team estimates it cuts tuning from 11–15 hours to about 15 minutes per concept.',
    metric: '11–15 hours to about 15 minutes per concept, estimated',
    caveat: "The time saving is the team's estimate, not a measured result.",
    aliases: ['apollo', 'apollo tyres', 'tyre', 'tyres', 'tire', 'tread', 'cad', 'workbench', 'r&d', 'time saved', 'hours', 'work experience', 'experience', 'worked'],
    open: 'experience',
    source: '#experience',
  },
  {
    id: 'tata-electronics',
    title: 'Tata Electronics',
    scope: 'experience',
    setting: 'background',
    date: 'Dec 2025 – Jan 2026',
    role: 'Data Analyst Intern, Hosur',
    answer: 'He started as a data analyst intern at Tata Electronics in Hosur, from December 2025 to January 2026.',
    aliases: ['tata', 'tata electronics', 'data analyst', 'first job', 'work history', 'worked'],
    open: 'experience',
    source: '#experience',
  },
  {
    id: 'education',
    title: 'Education',
    scope: 'about',
    setting: 'background',
    date: '2023 – 2027',
    role: 'B.Tech Computer Science student',
    answer:
      'He studies Computer Science (B.Tech) at SRM Institute of Science and Technology, 2023 to 2027, with a CGPA of 9.08.',
    aliases: ['education', 'degree', 'college', 'university', 'study', 'studies', 'srm', 'cgpa', 'gpa', 'graduate', 'btech', 'student'],
    open: 'experience',
    source: '#experience',
  },
  {
    id: 'testing',
    title: 'How he tests',
    scope: 'about',
    setting: 'background',
    date: CHECKED,
    role: 'Working method',
    answer:
      'Hari tests an agent on cases it has not seen, against a baseline on the same model. Switchboard ran on 100 unseen benchmark tasks and Kist on 50 simulated call scenarios, each next to a simpler agent.',
    aliases: ['test', 'tests', 'testing', 'evaluate', 'evaluation', 'evals', 'eval', 'measure', 'measures', 'baseline', 'quality', 'how do you know', 'metrics'],
    open: 'work',
    source: '#work',
  },
  {
    id: 'skills-agents',
    title: 'Skills: agents and evals',
    scope: 'skills',
    setting: 'background',
    date: CHECKED,
    role: 'Skills list',
    answer:
      'For agents he works with LangGraph, MCP, tool calling, RAG, multi-agent setups with a verifier, human approval, and voice on LiveKit. For evals he uses held-back test sets, Promptfoo, LLM judges and Langfuse.',
    aliases: ['skill', 'skills', 'stack', 'langgraph', 'mcp', 'rag', 'tool calling', 'multi agent', 'livekit', 'promptfoo', 'langfuse', 'llm judge', 'framework', 'frameworks', 'tech'],
    open: 'about',
    source: '#about',
  },
  {
    id: 'skills-models',
    title: 'Skills: models',
    scope: 'skills',
    setting: 'background',
    date: CHECKED,
    role: 'Skills list',
    answer:
      'For models he works with Qwen3.5 2B and 4B, LoRA, distillation, GRPO, PyTorch, PEFT, vLLM, MLX and scikit-learn.',
    aliases: ['grpo', 'reinforcement', 'reinforcement learning', 'pytorch', 'peft', 'vllm', 'mlx', 'scikit', 'machine learning', 'ml', 'lora', 'distillation', 'skills'],
    open: 'about',
    source: '#about',
  },
  {
    id: 'skills-engineering',
    title: 'Skills: product and delivery',
    scope: 'skills',
    setting: 'background',
    date: CHECKED,
    role: 'Skills list',
    answer:
      'For product work he uses Python, TypeScript, Java, Go, SQL, FastAPI, Django REST, Node.js, Next.js and React, with Postgres, MongoDB, Redis and Kafka behind them. He delivers with Docker, Kubernetes, AWS, GCP Cloud Run and GitHub Actions.',
    aliases: ['python', 'typescript', 'java', 'go', 'golang', 'sql', 'react', 'nextjs', 'next.js', 'fastapi', 'django', 'node', 'postgres', 'mongodb', 'redis', 'kafka', 'docker', 'aws', 'gcp', 'cloud', 'backend', 'frontend', 'language', 'languages', 'programming', 'skill', 'skills', 'stack', 'tech'],
    open: 'about',
    source: '#about',
  },
  {
    id: 'ask-box',
    title: 'How this box works',
    scope: 'about',
    setting: 'background',
    date: CHECKED,
    role: 'This page',
    answer:
      "This box searches a short, reviewed list of Hari's published results and shows what it looked up. When a language model is switched on, the model writes the answer from those records only.",
    aliases: ['this agent', 'this box', 'this chat', 'chatbot', 'how does this work', 'are you ai', 'are you real', 'which model are you', 'who are you', 'what are you'],
    open: 'about',
    source: '#ask',
  },
]

export const byId = new Map(EVIDENCE.map((e) => [e.id, e]))
