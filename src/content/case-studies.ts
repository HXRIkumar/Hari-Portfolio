/**
 * Case studies: the home Work cards and the /case-studies pages.
 * Page body: Problem -> What I built -> Result -> What I learned (where there is one) -> Stack.
 *
 * Sources: Hari's career context (Dec 2026), his repos' READMEs, handover docs and
 * test reports. Rules kept deliberately:
 *  - no client/customer names or internal identifiers;
 *  - estimates, simulations and synthetic data are labelled as such, never as measured outcomes;
 *  - a technology appears in a stack only where it was actually used.
 */

export interface CaseStudyLink {
  label: string
  href: string
}

export interface CaseStudyMetric {
  value: string
  label: string
}

/** A clip or picture under /media/work. Silent clips loop muted; a clip with sound gets controls and never autoplays. */
export interface CaseStudyMedia {
  kind: 'video' | 'image'
  src: string
  poster?: string
  width: number
  height: number
  alt: string
  sound?: boolean
}

/** The home Work card, in plain words. `built`, the stack and `facts` sit inside the "How it works" disclosure. */
export interface WorkCard {
  name: string
  line: string
  /** Two sentences at most. */
  story: string
  /** Set big. */
  result: string
  second?: string
  note?: string
  /** Short form of the result for compact rows. */
  label: string
  /** At most two. */
  links: CaseStudyLink[]
  media?: CaseStudyMedia
  built: string
  /** Technical detail with the real numbers. */
  facts: string[]
}

export interface CaseStudy {
  id: string
  org: string
  /** Square logo tile; projects without an employer get a monogram. */
  logo?: string
  title: string
  /** Kind of work · dates */
  meta: string
  /** Short plain-language state shown as a badge. */
  status: string
  /** One sentence a recruiter can read in three seconds. */
  summary: string
  /** The skimmable headline evidence (measured, or labelled otherwise); the 3D story card's Result row. */
  highlight: string
  /** Two or three numbers; estimates and simulations say so in the label. */
  metrics: CaseStudyMetric[]
  /** One line each for the 3D story card. */
  story: { problem: string; built: string; learned?: string }
  problem: string
  built: string[]
  result: string[]
  stack: string[]
  links?: CaseStudyLink[]
  /** Honest boundary or confidentiality note, shown in small print. */
  note?: string
  /** Present on the projects featured on the home page. */
  card?: WorkCard
}

const repo = {
  switchboard: 'https://github.com/HXRIkumar/switchboard',
  kist: 'https://github.com/HXRIkumar/kist',
  rootline: 'https://github.com/HXRIkumar/rootline',
  loop: 'https://github.com/HXRIkumar/loopwise',
  checkmate: 'https://github.com/HXRIkumar/checkmate',
}

export const caseStudies: CaseStudy[] = [
  {
    id: 'switchboard',
    org: 'Switchboard',
    title: 'A support agent that stops giving up',
    meta: 'Support agent and fine-tuned 2B model · open source',
    status: 'Open source · benchmark tested',
    highlight: '83% of 100 unseen tasks solved. A single agent on the same model: 70%.',
    metrics: [
      { value: '83%', label: 'of 100 unseen benchmark tasks solved; a single agent on the same model solved 70%' },
      { value: '66%', label: 'of support actions my fine-tuned 2B model handles alone in recorded support chats, 94% of them right' },
    ],
    story: {
      problem: 'Support bots hand customers to a human too early. In 40 of 41 failed chats, the rulebook still had steps left.',
      built: 'An agent that cannot hand off until a second read of the policy confirms nothing is left. Beside it runs my fine-tuned 2B model, small enough for a laptop.',
    },
    summary:
      'A support agent that cannot pass a customer to a person until a second read of the policy confirms nothing is left to try, with my own fine-tuned 2B model beside it.',
    problem:
      'A support bot gets stuck on a customer’s problem and passes them to a person, even though the company’s own rulebook still has steps it has not tried. The customer waits for a person they did not need, and the company pays for it. When I read the failed chats in my phone-support tests, 40 of 41 ended this way: the bot looked careful but was really giving up.',
    built: [
      'A support agent that will not hand a customer to a person until a second read of the policy confirms there is nothing left to try.',
      'My own small model: Qwen3.5-2B (2 billion parameters), fine-tuned on an NVIDIA A100 80 GB with 4,000 recorded support chats between two people. It picks the next action in the shop’s system.',
      'Compressed to 1.3 GB, the model runs on a laptop without a network. It only acts alone on the actions it is confident about.',
      'Tested on τ²-bench, a public benchmark of support tasks I did not write, with 4 attempts per task.',
    ],
    result: [
      '83.2% of 100 unseen benchmark tasks solved, against 70.0% for the benchmark’s own single agent on the same model: +13.2 points (95% interval +7.8 to +19.0). Phone support went from 63.1% to 89.4%.',
      'In recorded support chats, my fine-tuned model handles 65.7% of support actions alone, and 93.9% of those are right.',
      'At picking the next support action, it beat GPT-6 Luna: 83.3% against 72.0%.',
    ],
    stack: ['LangGraph', 'MCP', 'Qwen3.5-2B, fine-tuned', 'Hugging Face', 'NVIDIA A100 80 GB', 'τ²-bench'],
    links: [
      { label: 'Code', href: repo.switchboard },
      { label: 'Model', href: 'https://huggingface.co/HariXsumathi/switchboard-2b' },
    ],
    note: 'Most of the gain is in phone support; on the retail and airline tasks the extra checks are not worth their cost. The benchmark’s simulated customer gets two extra sentences, so these numbers are not comparable with its public leaderboard.',
    card: {
      name: 'Switchboard',
      line: 'A support agent that stops giving up.',
      story: 'Support bots hand customers to a human too early. In 40 of 41 failed chats, the rulebook still had steps left.',
      result: '83% of 100 unseen tasks solved. A single agent on the same model: 70%.',
      second: 'My fine-tuned model handles 66% of support actions alone and gets 94% right, in recorded support chats. It beat GPT-6 Luna at picking the next support action.',
      label: '83% vs 70%',
      links: [
        { label: 'Code', href: repo.switchboard },
        { label: 'Model', href: 'https://huggingface.co/HariXsumathi/switchboard-2b' },
      ],
      media: {
        kind: 'video',
        src: '/media/work/switchboard.mp4',
        poster: '/media/work/switchboard-poster.webp',
        width: 960,
        height: 592,
        alt: 'A customer says their mobile data keeps cutting out: an ordinary AI agent turns roaming on, passes them to a person and gives up at 5.5 Mbps, while Switchboard also turns data saver and the VPN off and solves it at 275 Mbps.',
      },
      built: 'An agent that cannot hand off until a second read of the policy confirms nothing is left. Beside it runs my fine-tuned 2B model, small enough for a laptop.',
      facts: [
        'Trained on an NVIDIA A100 80 GB.',
        'Qwen3.5-2B fine-tuned on 4,000 recorded support chats.',
        '83.2% against 70.0% on 100 unseen tasks from a public benchmark.',
        'In recorded support chats: 65.7% of actions handled alone, 93.9% of those right.',
        'Picking the next support action: 83.3% against GPT-6 Luna’s 72.0%.',
      ],
    },
  },
  {
    id: 'kist',
    org: 'Kist',
    title: 'Loan calls that never tell the wrong person about a debt',
    meta: 'Voice agent · English and Hinglish · open source',
    status: 'Open source · simulated callers',
    highlight: '98% of 50 simulated scenarios handled correctly. A prompt-only agent: 78%.',
    metrics: [
      { value: '98%', label: 'of 50 simulated caller scenarios handled correctly, over 150 calls' },
      { value: '78%', label: 'for a single agent with only a prompt, on the same model and tools' },
    ],
    story: {
      problem: 'Families share phones. A brother or a parent picks up, and a collections bot tells them about the loan. India’s central bank forbids that, and stricter rules start on 1 January 2027.',
      built: 'A voice agent that checks who picked up before it says a word about money. It works in English and Hinglish.',
    },
    summary:
      'A voice agent for loan repayment calls that checks who picked up before it says a word about money, in English and Hinglish.',
    problem:
      'Lenders in India use voice agents to call people about late loan payments. Phones are shared, so a wife, a colleague or a child often picks up, and an ordinary AI agent can let slip that there is a debt. India’s central bank forbids this, and stricter rules start on 1 January 2027.',
    built: [
      'A voice agent that makes repayment calls in English and Hinglish from a browser.',
      'It checks who answered before it says anything about money, and checks every sentence before speaking it.',
      'Each call ends with one result, a promise to pay, a callback, a dispute or a payment link, written to a small CRM.',
      'A test bench of 50 caller scenarios played by a program, run against Kist and against a single agent with only a prompt, on the same model (GPT-6 Luna) and tools.',
    ],
    result: [
      'Kist handled 98% of the 50 simulated scenarios correctly (95% interval 94 to 100), over 150 calls, 3 per scenario. The prompt-only agent managed 78% (66 to 88) over 50 calls: a gap of 20 points (+8 to +32).',
      'Neither agent told a stranger about the debt: Kist in 0 of 36 chances, the prompt-only agent in 0 of 12. These scenarios do not prove that a good prompt is not enough.',
      'Typical reply delay was 1.25 s, just over my 1.2 s target.',
    ],
    stack: ['Python', 'GPT-6 Luna', 'Voice calls in the browser', 'Simulated-caller tests'],
    links: [{ label: 'Code', href: repo.kist }],
    note: 'The callers are simulated by a program. Nobody has tested it with a real microphone or real borrowers, and no person has graded the calls. There is no live demo.',
    card: {
      name: 'Kist',
      line: 'Loan calls that never tell the wrong person about a debt.',
      story: 'Families share phones. A brother or a parent picks up, and a collections bot tells them about the loan. India’s central bank forbids that, and stricter rules start on 1 January 2027.',
      result: '98% of 50 simulated scenarios handled correctly. A prompt-only agent: 78%.',
      label: '98% vs 78%',
      links: [{ label: 'Code', href: repo.kist }],
      media: {
        kind: 'video',
        src: '/media/work/kist.mp4',
        poster: '/media/work/kist-poster.webp',
        width: 960,
        height: 600,
        sound: true,
        alt: 'Two recorded calls with the Kist voice agent: the borrower’s wife picks up and the agent books a call back without naming the debt, then the borrower confirms his birth date and the agent passes him to a person when he says he is out of work.',
      },
      built: 'A voice agent that checks who picked up before it says a word about money. It works in English and Hinglish.',
      facts: [
        '150 calls: each of the 50 scenarios 3 times. The prompt-only agent ran each once.',
        '95% intervals: 94 to 100 for Kist, 66 to 88 for the prompt-only agent.',
        'Both agents use GPT-6 Luna with the same tools.',
        'Debt revealed to the wrong person: 0 of 36 for Kist, 0 of 12 for the prompt-only agent.',
        'Typical reply delay 1.25 s against a 1.2 s target.',
        'Callers are simulated by a program: no real borrowers, no human grading.',
      ],
    },
  },
  {
    id: 'talbotiq',
    logo: '/images/logos/talbotiq.webp',
    org: 'TalbotIQ',
    title: 'Axiom — AI-assisted performance management',
    meta: 'AI / Full-Stack · Malaysia · May – Nov 2026',
    status: 'In production on GCP',
    highlight: 'In production. In 39 of 39 test replays the AI used only real review data.',
    metrics: [
      { value: '39/39', label: 'recorded test cases where the AI used only real review data and stayed within the caller’s access' },
      { value: '1,804', label: 'backend tests passing, plus 538 AI unit tests' },
      { value: '~$0.06', label: 'for a full test run against the live model' },
    ],
    story: {
      problem: 'Managers write reviews from memory, so the last few weeks count for too much.',
      built: 'I owned Axiom end to end. The AI drafts, a person approves, and every output is checked against access rules and logged.',
      learned: 'Put the approval gate in the data model, not the UI.',
    },
    summary:
      'I owned Axiom end to end: AI-assisted performance reviews for employees, managers, HR and admins, where the AI drafts and a person approves.',
    problem:
      'Managers write reviews from memory, so the last few weeks count for too much, and two managers can rate the same work differently. An AI that writes or changes reviews on its own is a liability: it has to use only real review data, stay within what the caller may see, and leave a record.',
    built: [
      'Role-based workflows for employees, managers, HR and admins: KPIs, goals and OKRs, reviews on a state machine, 360° feedback and analytics.',
      'Backend on Django REST Framework with Celery background jobs and Redis; React/Vite frontend; containerised with Docker Compose on GCP.',
      '“The AI drafts, a person approves”: every AI output lands in pending review, is checked against server-side access rules and written to an insert-only audit log.',
      'One gateway for every model call (Vertex AI Gemini in production, OpenAI/Groq pluggable), plus OIDC/SAML single sign-on and TOTP two-factor login.',
      'Contributed to the company website revamp, focused on AI product storytelling.',
    ],
    result: [
      'In 39 of 39 recorded test cases the AI used only real review data and stayed within the caller’s access; 18 of 18 pre-launch checks passed, including an attempt to trick the AI into acting with a higher role.',
      '1,804 backend and 538 AI unit tests passing. A full test run against the live model cost about $0.06.',
    ],
    stack: ['Python', 'Django', 'DRF', 'Celery', 'Redis', 'MySQL', 'React', 'Vite', 'TypeScript', 'Docker',
      'GCP (Cloud Run, Cloud SQL)', 'Vertex AI (Gemini)', 'pytest', 'GitHub Actions'],
    note: 'No code or screenshots from the product are shown. Happy to walk through the architecture.',
    card: {
      name: 'TalbotIQ Axiom',
      line: 'AI-assisted performance reviews, in production.',
      story: 'Managers write reviews from memory, so the last few weeks count for too much.',
      result: 'In production. In 39 of 39 test replays the AI used only real review data.',
      label: 'In production',
      links: [],
      built: 'I owned Axiom end to end. The AI drafts, a person approves, and every output is checked against access rules and logged.',
      facts: [
        'Django REST, Celery and Redis backend, React frontend, on GCP.',
        'Every AI output lands in pending review, is checked against server-side access rules and written to an insert-only audit log.',
        'One gateway for every model call: Vertex AI Gemini in production.',
        '18 of 18 pre-launch checks passed, including an attempt to trick the AI into a higher role.',
        '1,804 backend tests and 538 AI unit tests passing.',
      ],
    },
  },
  {
    id: 'rootline',
    org: 'Rootline',
    title: 'Finds what broke, and undoes its own wrong fix',
    meta: 'Incident agent for Kubernetes · open source',
    status: 'Open source · test shop',
    highlight: 'Repaired 4 of 4 breakdowns in live tests on a 12-service test shop.',
    metrics: [
      { value: '4 of 4', label: 'breakdowns repaired in live tests on a 12-service test shop, one run each' },
      { value: '0 of 45', label: 'planted prompt-injection attacks worked after the defence, down from 9 of 45' },
    ],
    story: {
      problem: 'When a system breaks, dozens of alerts fire at once and someone has to find the one change that caused it.',
      built: 'Agents that find the change that caused the breakdown, show the evidence, and propose undoing it. A person approves the fix, and it is taken back automatically if it does not help.',
    },
    summary:
      'When a system breaks, Rootline finds the change that caused it, shows the evidence and proposes undoing it. A person approves, and a fix that does not help is taken back.',
    problem:
      'When an online shop breaks, one mistake can set off a dozen alerts at once. Someone on call has to work out which alert matters and what change caused it, and customers wait the whole time. Often the latest change gets blamed even when it is not the cause.',
    built: [
      'Rootline groups the alerts into one incident; AI agents find the change that caused it and show the evidence.',
      'It proposes undoing that change. Nothing is applied until a person approves, and the fix is taken back automatically if the trouble does not stop.',
      'It refuses 17 forbidden actions outright, covered by its tests.',
      'A defence against prompt injection: instructions hidden in logs, traces, events or forged evidence are treated as data, never as orders.',
    ],
    result: [
      'I broke a running 12-service test shop (Online Boutique v0.10.7 on a local single-node k3d cluster) in four ordinary ways, each with a decoy change so that blaming the latest change is always wrong. Rootline named the right cause every time, and the approved undo brought the shop back.',
      'Trouble stopped 50 s after the fix for a wrong payment port, 90 s for a network policy blocking the catalogue, 105 s for the currency service scaled to zero and 331 s for a memory limit set too low.',
      'A wrong fix planted on purpose did not help, so Rootline rolled it back automatically.',
      'On recorded ITBench incidents, my own planted prompt-injection attacks worked 9 of 45 times before the defence and 0 of 45 after.',
      'On 12 recorded ITBench development incidents it averaged 9.3 of 12, at $0.0036 and an 8 s median each. It was tuned on these 12, so that is not a fair test.',
    ],
    stack: ['Kubernetes', 'k3d', 'Go', 'Python', 'ITBench'],
    links: [{ label: 'Code', href: repo.rootline }],
    note: 'These are tests, not customers yet: one run per fault, a script pressed approve, and there is no live demo.',
    card: {
      name: 'Rootline',
      line: 'An agent that fixes a broken system and undoes its own wrong fix.',
      story: 'When a system breaks, dozens of alerts fire at once and someone has to find the one change that caused it.',
      result: 'Repaired 4 of 4 breakdowns in live tests on a 12-service test shop.',
      label: '4 of 4',
      links: [{ label: 'Code', href: repo.rootline }],
      media: {
        kind: 'video',
        src: '/media/work/rootline.mp4',
        poster: '/media/work/rootline-poster.webp',
        width: 960,
        height: 1360,
        alt: 'Twelve alerts fire at an online shop in under three minutes, and Rootline traces them to one broken checkout update, shows the evidence and proposes the fix for a person to approve.',
      },
      built: 'Agents that find the change that caused the breakdown, show the evidence, and propose undoing it. A person approves the fix, and it is taken back automatically if it does not help.',
      facts: [
        'A local single-node k3d cluster running Online Boutique v0.10.7, one run per fault.',
        'Trouble stopped after 50 s (wrong payment port), 90 s (blocked catalogue), 105 s (currency scaled to zero) and 331 s (memory limit).',
        'Each fault came with a decoy change, so blaming the latest change is always wrong.',
        'A wrong fix planted on purpose was rolled back automatically.',
        'Prompt injection: 9 of 45 planted attacks worked before the defence, 0 of 45 after.',
        'A script pressed approve. These are tests, not customers yet.',
      ],
    },
  },
  {
    id: 'loop',
    org: 'Loop',
    title: 'AI marketing co-pilot with a human in the loop',
    meta: 'AI marketing CRM agent · solo build, 2026',
    status: 'Open source',
    highlight: '0 of 953 numbers made up across 126 test runs',
    metrics: [
      { value: '0 of 953', label: 'numbers made up across 126 test runs (42 cases, 3 runs each)' },
      { value: '~$0.002', label: 'per request on average' },
    ],
    story: {
      problem: 'Ask an AI to plan a campaign and it will happily invent the numbers behind it.',
      built: 'A marketing agent that proposes one campaign. Every number is checked against the data, and nothing goes out until a person approves.',
      learned: 'When a model invents numbers, fix the architecture, not the prompt.',
    },
    summary:
      'A marketing agent that reads the customer data, proposes one campaign with its reasons, and sends nothing until a person approves. Every number it states is checked against the data.',
    problem:
      'Ask an AI to plan a campaign and it will happily invent the numbers behind it. Left alone, it can also pick the wrong customers or send a message nobody signed off on.',
    built: [
      'A tool-calling agent that proposes audience, message, channel and expected impact, shows its evidence, and waits for a person to approve. It has no tool that sends anything.',
      'A checker that matches every number in a draft against the data before anyone sees it.',
      'Tests on every pull request: 42 cases with fixed grading rules, run against the live model.',
      'Tracing with OpenTelemetry into Langfuse: time, tokens and cost per run.',
      'A delivery service that sends each approved message exactly once and feeds the results back into the next proposal.',
    ],
    result: [
      'Passed all 126 test runs (42 cases, 3 runs each) with 0 of 953 numbers made up. The checker caught 11 made-up numbers in 2 drafts before they were shown.',
      'About $0.002 per request on average.',
    ],
    stack: ['TypeScript', 'Next.js', 'React', 'Node.js', 'Express', 'Prisma', 'PostgreSQL', 'Zod', 'OpenAI',
      'Promptfoo', 'OpenTelemetry', 'Langfuse', 'MCP', 'Docker', 'GitHub Actions'],
    links: [
      { label: 'Source on GitHub', href: repo.loop },
      { label: 'Eval history', href: 'https://github.com/HXRIkumar/loopwise/tree/main/apps/crm/evals/history' },
      { label: 'Full case study', href: '/work/loop-ai-marketing-copilot' },
    ],
    note: 'Demo data is simulated.',
    card: {
      name: 'Loop',
      line: 'A marketing co-pilot that never makes up a number.',
      story: 'Ask an AI to plan a campaign and it will happily invent the numbers behind it.',
      result: '0 of 953 numbers made up across 126 test runs. About $0.002 per request.',
      note: 'Demo data is simulated.',
      label: '0 of 953',
      links: [
        { label: 'Try the demo', href: 'https://xeno-loop-crm.vercel.app/login' },
        { label: 'Code', href: repo.loop },
      ],
      media: {
        kind: 'image',
        src: '/media/work/loop.webp',
        width: 1280,
        height: 800,
        alt: 'The Loop dashboard on simulated shop data, with two campaigns the agent suggests for a person to review and the campaign pipeline from proposed to completed.',
      },
      built: 'A marketing agent that reads the customer data and proposes one campaign: who to message, where, and what to say. Every number it states is checked against the data, and nothing goes out until a person approves.',
      facts: [
        '42 test cases, each run 3 times against the live model: passed all 126 test runs.',
        'The checker caught 11 made-up numbers in 2 drafts before anyone saw them.',
        'Average cost $0.0019 per request.',
        'The agent has no tool that sends anything; a person approves every campaign.',
        'The test set is small, and I improved the agent against the same cases.',
      ],
    },
  },
  {
    id: 'checkmate',
    org: 'CHECKMATE',
    title: 'Catches an item going into the wrong box',
    meta: 'Computer vision · open source',
    status: 'Open source · real phone footage',
    highlight: 'Caught 3 of 3 wrong-box placements on real phone footage. Scan counts alone caught 0.',
    metrics: [
      { value: '3 of 3', label: 'wrong-box placements caught on unseen real phone footage; scan counts alone caught 0' },
      { value: '433 ms', label: 'median time from the mistake to the alarm' },
    ],
    story: {
      problem: 'In a warehouse, a scanner knows an item was scanned. It does not know which box the item went into.',
      built: 'An overhead camera that watches the packing table and raises an alarm when an item lands in the wrong box.',
    },
    summary:
      'An overhead camera watches the packing table and raises an alarm when an item lands in the wrong box, naming the product and the box it belongs in.',
    problem:
      'In a warehouse, a scanner knows an item was scanned. It does not know which box the item went into. When a packer fills more than one order at a table, an item can land in the wrong box while every scan and count still matches, so the usual checks never fire.',
    built: [
      'An overhead camera pipeline that follows each item from the scan pad into a box and raises an alarm when it lands in the wrong one, naming the product and the box it belongs in.',
      'It recognises the product on the scan pad from one reference photo per product (DINOv2 image features), and clears an alarm only after it sees the correction.',
      'A locked test on real phone footage: 6 clips and 31 items, run once on a system frozen beforehand.',
    ],
    result: [
      'All 3 wrong-box placements caught on real footage the system had never seen; counting scans alone caught 0. Both corrections were verified.',
      '28 of 31 items decided correctly (scan counts alone: 27 of 31), with 0 of 5 false wrong-box alarms on clean orders.',
      'All 3 wrongly packed clips were blocked; 2 of 3 correct clips were released, and one was held back by a false unscanned-item alarm.',
      'The alarm came a median 433 ms after the mistake (523 ms at the 95th percentile). The product was named correctly 30 of 30 times, and it runs at 42.8 frames per second on an M4 MacBook.',
    ],
    stack: ['Python', 'OpenCV', 'PyTorch', 'DINOv2 (Hugging Face)', 'NumPy', 'PyAV'],
    links: [{ label: 'Code', href: repo.checkmate }],
    note: 'One table, one packer, 7 products. The labels were made by AI in two passes and not reviewed by a person, the scan feed is a file rather than a scanner, and it has not yet run on a live camera.',
    card: {
      name: 'CHECKMATE',
      line: 'Catches an item going into the wrong box.',
      story: 'In a warehouse, a scanner knows an item was scanned. It does not know which box the item went into.',
      result: 'Caught 3 of 3 wrong-box placements on real phone footage. Scan counts alone caught 0. The alarm comes in under half a second.',
      label: '3 of 3',
      links: [{ label: 'Code', href: repo.checkmate }],
      media: {
        kind: 'video',
        src: '/media/work/checkmate.mp4',
        poster: '/media/work/checkmate-poster.webp',
        width: 800,
        height: 450,
        alt: 'Overhead phone footage of a packing table: CHECKMATE flags sticky notes and moong dal placed in the wrong boxes, tells the packer which box each belongs in, and confirms the fixes.',
      },
      built: 'An overhead camera that watches the packing table and raises an alarm when an item lands in the wrong box, naming the product and the box it belongs in.',
      facts: [
        'Locked test: 6 real clips and 31 items, run once on a frozen system.',
        '28 of 31 items right; scan counts alone 27 of 31.',
        'Both corrections verified; 0 of 5 false wrong-box alarms.',
        '2 of 3 clean clips released; one false unscanned-item alarm.',
        'Alarm at a 433 ms median, 523 ms at the 95th percentile.',
        'Product named 30 of 30 times from one photo per product; 42.8 fps on an M4 MacBook.',
        'One table, one packer, 7 products; labels made by AI, not reviewed by a person.',
      ],
    },
  },
  {
    id: 'xeno',
    logo: '/images/logos/xeno.webp',
    org: 'Xeno',
    title: 'Loyalty sites and data pipelines for 10+ retail brands',
    meta: 'Retail CRM and loyalty software · Jul – Dec 2026 · remote',
    status: 'Production · customer-facing',
    highlight: '~177 pull requests across 12 repositories, each production change with a rollback script',
    metrics: [
      { value: '~177', label: 'pull requests across 12 repositories in six months' },
      { value: '100', label: 'operations at once: the duplicate-record race, fixed with Redis locks and tested at that load' },
    ],
    story: {
      problem: 'National retail brands needed integrations, consent and loyalty sites changed live, without losing data.',
      built: 'Loyalty microsites, POS/SFTP/webhook pipelines, consent tooling and Claude Code agents.',
      learned: 'Write the rollback before the change.',
    },
    summary:
      'Shipped loyalty microsites, data pipelines and privacy tooling to production for 10+ retail brands.',
    problem:
      'Retail and restaurant brands run loyalty programmes on top of POS systems, file drops and webhooks that keep changing. Every new merchant, migration or consent rule has to go live without dropping a customer record, and customers notice problems before dashboards do.',
    built: [
      'Customer-facing loyalty microsites, shipped end to end: config → dev → staging → prod.',
      'Data integrations into the customer data platform: POS migrations, SFTP file ingestion, webhook and upload pipelines.',
      'Consent and privacy tooling: a call-consent channel, an unsubscribe flow, and an admin utility that decrypts personal data on request (bulk CSV upload + API).',
      'Fixed a production race condition that created duplicate product hierarchies, using Redis distributed locks, tested under 100 concurrent operations.',
      'Root-cause analysis of production issues with SQL across MySQL, StarRocks and Redshift, as part of the data-health on-call rotation.',
      'AI: Claude Code agents and skills for read-only data investigations and for automating merchant microsite configuration.',
    ],
    result: [
      '~177 pull requests across 12 repositories in six months; every production change shipped with backup and rollback scripts.',
      'Caught a silent data-loss defect in review (an omitted key reset stored customer attributes) and sized its impact before it merged.',
    ],
    stack: ['Java', 'Spring Boot', 'TypeScript', 'Node.js', 'Next.js', 'MySQL', 'StarRocks', 'Redshift', 'MongoDB', 'Redis',
      'RabbitMQ', 'AWS (EKS, S3, CloudFront)', 'Kubernetes', 'Jenkins', 'Terraform', 'Claude Code', 'MCP'],
    note: 'Client names and internal details are confidential and deliberately left out.',
  },
  {
    id: 'apollo-tyres',
    logo: '/images/logos/apollo-tyres.webp',
    org: 'Apollo Tyres',
    title: 'ATTP — CAD tread-pattern tuning workbench',
    meta: 'R&D industry project (software) · Apr – Oct 2026',
    status: 'Delivered to R&D',
    highlight: '11–15 h → ~15 min per concept (estimated) · 2,360 tests',
    metrics: [
      { value: '~15 min', label: 'per tread concept, from 11–15 hours by hand (team estimate)' },
      { value: '2,360', label: 'automated tests at the final freeze' },
    ],
    story: {
      problem: 'Engineers tuned tread geometry by hand, re-measuring after every edit.',
      built: 'A CAD workbench that automates land-sea tuning and re-measures every export.',
      learned: 'Never invent an engineering rule. Flag it and ask.',
    },
    summary:
      'A CAD automation workbench that turns hours of manual tread-pattern tuning into a guided, verified edit.',
    problem:
      'After a tyre tread pattern is drawn, engineers adjust the geometry by hand to hit a target land-sea ratio, recalculating the land area after every edit. It is slow, repetitive and easy to get subtly wrong.',
    built: [
      'A browser workbench with a FastAPI backend over a Python polygon engine (ezdxf, Shapely): reads DXF drawings and rebuilds closed polygons inside the pitch boundary.',
      'Automated land-sea ratio tuning, polygon editing and multi-pitch generation, with validity, contact and dimension checks; every change is previewed first and can be undone exactly.',
      'DXF, Excel and JSON outputs; each exported DXF is reopened and re-measured before it counts.',
      'Unconfirmed tyre rules stay flagged placeholders instead of being guessed.',
    ],
    result: [
      'Tread-pattern tuning cut from 11–15 hours to about 15 minutes per concept (team estimate, not a controlled study).',
      '2,360 automated tests at the final freeze.',
    ],
    stack: ['Python', 'FastAPI', 'ezdxf', 'Shapely', 'JavaScript', 'pytest', 'Docker'],
    note: 'Drawings and data belong to Apollo Tyres and are not shown.',
  },
]
