import type { Project, SourceRef } from './types'

/** Every source link points at a pinned commit, so a number never drifts from its file. */
const PINNED = {
  switchboard: ['switchboard', '07a8378e64cfe9aaf85829602d2f0caa7a70726a'],
  conduit: ['LLM-Gateway', '92f322ce40cf1a70781506eff82d925033d4f5ac'],
  loopwise: ['loopwise', 'dfedc626883f176d37101bc7f44b7f7dae3a25ef'],
  agentproof: ['AgentProof', '0bad0429d11b66f83459a4a3e42f15fa6aa71cc9'],
  kwtl: ['knowing-when-to-look', 'fe1c5360062cdd1aa2f082fafff9e15146538539'],
  rootline: ['rootline', '51e15c52462d1450933a43f8ff58254ab4b6ab75'],
  kist: ['kist', '3abe74c50423f8d53cef7427783c8de56f2d598d'],
} as const

function src(repo: keyof typeof PINNED, path: string): SourceRef {
  const [name, sha] = PINNED[repo]
  return { label: path, href: `https://github.com/HXRIkumar/${name}/blob/${sha}/${path}` }
}

const repo = (name: string) => `https://github.com/HXRIkumar/${name}`

/** Marks copy a page builder still has to write from the project's repo and facts.md. */
const TODO = 'TODO: write this from build/COPY.md section 3 and check every number against facts.md.'

/** In display order, strongest first. */
export const projects: Project[] = [
  {
    slug: 'switchboard',
    name: 'Switchboard',
    aka: 'with Conduit',
    line: 'A support agent that checks every policy step before it hands a customer to a person.',
    summary: 'A support agent that checks every policy step before a hand-over, with a Go gateway and a fine-tuned open model.',
    tags: ['Python', 'LangGraph', 'τ²-bench', 'LoRA fine-tuning', 'GRPO', 'Go gateway'],
    status: 'Public repo',
    repoUrl: repo('switchboard'),
    evidence: {
      figure: '83.2%',
      claim: 'of tasks solved',
      baseline: '70.0% for a single agent, same model and tools',
      sample: '100 unseen τ²-bench tasks × 4 runs · +13.2 points, 95% CI +7.8 to +19.0',
      source: src('switchboard', 'bench/results/test.json'),
    },
    meta: [
      { label: 'Status', value: 'Public repo' },
      { label: 'Benchmark', value: 'τ²-bench, official test split' },
      {
        label: 'Stack',
        value: 'Python, LangGraph, FastMCP, FastAPI, Go, Kafka, Kubernetes, Qwen3.5-4B (LoRA, GRPO)',
      },
      { label: 'Code', value: 'HXRIkumar/switchboard', href: repo('switchboard') },
      { label: 'Gateway', value: 'HXRIkumar/LLM-Gateway', href: repo('LLM-Gateway') },
    ],
    problem: [
      'LLM support agents hand customers to a person too early. The policy often has steps left that would solve the case.',
      "On τ²-bench, a single agent with good tools solves 70.0% of the test tasks. When I read its failed conversations, many ended in a hand-over the policy didn't call for.",
    ],
    built: [
      'Switchboard is a LangGraph support agent for retail orders, airline bookings and telecom plans. Code around every tool call catches invented IDs and repeated changes. Before a change, a second model call re-reads the policy. Before a hand-over, a review lists the policy steps left open, and the transfer goes through when that list is empty.',
      'Conduit, my Go gateway, sits in front of the model. It handles fallback, budgets that parallel requests cannot overspend, streaming and traces, and asks a smaller model first. A feedback loop on Kafka meters every request, grades a sample of replies and queues doubtful ones for a person.',
      'I fine-tuned Qwen3.5-4B with LoRA on an NVIDIA A100: a supervised run on 158 of my own agent conversations, then a round of reinforcement learning.',
      'The supervised data comes from an open-weight teacher, Qwen3.5-9B. I kept only the conversations the benchmark scored as solved, so the weights can be published under Apache 2.0. Training scores the agent\'s own words; the policy, the customer and the tool results are context.',
      "The untuned model's weak point was consistency, so I moved from imitation to reinforcement learning (GRPO) on whole conversations, rewarded by the benchmark's own check of the database. I wrote the GRPO loop. Each attempt is scored against the model's other attempts at the same task, and an attempt that misses the goal earns up to 0.4 for the correct changes it made. To keep the model from memorising the 57 practice tasks, I generate new ones whose right answer I know from how they were made, and check them in the real environment. No test or development customer is used in training.",
    ],
    measured: [
      "I used τ²-bench's official split and held 40 training tasks back as a dev set. I wrote the targets before the test run, tagged the agent's commit, and ran the 100 test tasks once, four attempts each.",
      'The baseline is a single agent with the same model and tools. A third run used my instructions with the code checks removed, to see how much came from the prompt. Intervals are paired bootstrap at 95%.',
      'The simulated customer is a cheaper model than the public leaderboard uses, so these numbers compare the agents with each other, not with the leaderboard. For the fine-tuned model, I pick the version to publish on development tasks. The test set is not used to choose it.',
    ],
    results: [
      {
        measure: 'Tasks solved, pass^1 (100 test tasks × 4)',
        result: '83.2% (95% CI 77.8 to 88.5)',
        baseline: '70.0% (63.5 to 76.5), single agent',
        source: src('switchboard', 'bench/results/test.json'),
      },
      {
        measure: 'Difference',
        result: '+13.2 points (95% CI +7.8 to +19.0)',
        baseline: 'single agent',
        source: src('switchboard', 'bench/results/test.json'),
      },
      {
        measure: 'Solved on all 4 attempts, pass^4',
        result: '64%',
        baseline: '46%',
        source: src('switchboard', 'bench/results/test.json'),
      },
      {
        measure: 'Telecom tasks, pass^1',
        result: '89.4%',
        baseline: '63.1%',
        source: src('switchboard', 'bench/results/test.json'),
      },
      {
        measure: 'Same instructions, code checks removed',
        result: '67%',
        baseline: '83.2% with checks',
        source: src('switchboard', 'bench/results/test.json'),
      },
      {
        measure: 'Agent model cost per conversation',
        result: '$0.0028',
        baseline: '$0.0013, single agent',
        source: src('switchboard', 'bench/results/test.json'),
      },
      {
        measure: 'Conduit added latency at 64 users, p50 / p95',
        result: '1.7 / 6.0 ms',
        baseline: '76.7 / 188.8 ms, my Python version',
        source: src('conduit', 'docs/adr/0009-go-data-plane.md'),
      },
      {
        measure: 'Failed requests during a Kubernetes rollout',
        result: '0 of 8,142',
        baseline: '7 of 9,454 before the fix',
        source: src('switchboard', 'deploy/k8s/README.md'),
      },
      {
        measure: 'Turns recorded once with Kafka workers killed 15 times',
        result: '3,000 of 3,000',
        source: src('switchboard', 'docs/DESIGN.md'),
      },
    ],
    resultNote:
      'The checks pay off where a problem takes many steps, as in telecom. In retail and airline, the instructions alone did as well, at less cost.',
    notDone: [
      "The next result I'll publish is the fine-tuned 4B model's score on the same 100 test tasks, set next to the untuned 4B and the hosted model. The weights go up with it.",
    ],
    seo: {
      title: 'Switchboard',
      description:
        'A support agent that checks every policy step before a hand-over. 83.2% of 100 unseen τ²-bench tasks solved, against 70.0% for a single agent.',
    },
  },
  {
    slug: 'loopwise',
    name: 'Loopwise',
    line: 'A CRM agent that proposes campaigns from live data and sends nothing until a person approves.',
    summary: TODO,
    tags: ['TypeScript', 'Next.js', 'Postgres', 'Promptfoo', 'OpenTelemetry'],
    status: 'Public repo',
    repoUrl: repo('loopwise'),
    evidence: {
      figure: '0 of 953',
      claim: 'numbers without a source',
      baseline: "11 in the model's raw drafts",
      sample: '126 of 126 live eval runs passed (42 cases × 3)',
      source: src('loopwise', 'apps/crm/evals/history/v5-hardened-x3-live.md'),
    },
    meta: [
      { label: 'Status', value: 'Public repo' },
      { label: 'Code', value: 'HXRIkumar/loopwise', href: repo('loopwise') },
    ],
    problem: [TODO],
    built: [TODO],
    measured: [TODO],
    results: [
      {
        measure: 'Numbers in final answers with no source',
        result: '0 of 953',
        baseline: "11 in the model's raw drafts",
        source: src('loopwise', 'apps/crm/evals/history/v5-hardened-x3-live.md'),
      },
    ],
    notDone: [TODO],
    seo: {
      title: 'Loopwise',
      description:
        'A CRM agent that proposes campaigns from live data and waits for approval. 126 of 126 live eval runs passed; 0 of 953 numbers without a source.',
    },
  },
  {
    slug: 'agentproof',
    name: 'AgentProof',
    line: 'A local 4B model drafts cited support replies, and hard cases go to a hosted model.',
    summary: TODO,
    tags: ['Qwen3.5-4B', 'MLX', 'LangGraph', 'FastAPI', 'React'],
    status: 'Live demo',
    repoUrl: repo('AgentProof'),
    liveUrl: 'https://hxrikumar.github.io/AgentProof/',
    evidence: {
      figure: '50 of 64',
      claim: 'answers correct',
      baseline: '38 of 64 for the local model alone',
      sample: '64 frozen cases · +18.8 points, 95% CI +9.4 to +29.7',
      source: src('agentproof', 'reports/ANSWER_FINDINGS.md'),
    },
    meta: [
      { label: 'Status', value: 'Live demo, recorded and read-only' },
      { label: 'Code', value: 'HXRIkumar/AgentProof', href: repo('AgentProof') },
      { label: 'Live', value: 'hxrikumar.github.io/AgentProof', href: 'https://hxrikumar.github.io/AgentProof/' },
    ],
    problem: [TODO],
    built: [TODO],
    measured: [TODO],
    results: [
      {
        measure: 'Answers correct (64 frozen cases)',
        result: '50 of 64',
        baseline: '38 of 64, local model alone',
        source: src('agentproof', 'reports/ANSWER_FINDINGS.md'),
      },
    ],
    notDone: [`${TODO} It must say that a hosted model with retries reached 53 of 64.`],
    seo: {
      title: 'AgentProof',
      description:
        'Cited support replies from a local 4B model, with a hosted critic and escalation. 50 of 64 answers correct, against 38 of 64 for the local model alone.',
    },
  },
  {
    slug: 'knowing-when-to-look',
    name: 'Knowing When to Look',
    line: 'Ranks new CVEs on the day they are published by how likely they are to be attacked.',
    summary: TODO,
    tags: ['Python', 'scikit-learn', 'LangGraph', 'GitHub Actions'],
    status: 'Live demo',
    repoUrl: repo('knowing-when-to-look'),
    liveUrl: 'https://hxrikumar.github.io/knowing-when-to-look/',
    evidence: {
      figure: '57.1%',
      claim: 'of later-attacked CVEs in the top 5% on day one',
      baseline: 'CVSS 39.1%, EPSS 25.7%',
      sample: '116,709 CVEs, 191 attacked · 95% CI 48.1 to 66.0',
      source: src('kwtl', 'pilot/results/main.txt'),
    },
    meta: [
      { label: 'Status', value: 'Live demo' },
      { label: 'Code', value: 'HXRIkumar/knowing-when-to-look', href: repo('knowing-when-to-look') },
      {
        label: 'Live',
        value: 'hxrikumar.github.io/knowing-when-to-look',
        href: 'https://hxrikumar.github.io/knowing-when-to-look/',
      },
    ],
    problem: [TODO],
    built: [TODO],
    measured: [TODO],
    results: [
      {
        measure: 'Later-attacked CVEs caught in the top 5%',
        result: '57.1% (48.1 to 66.0)',
        baseline: 'CVSS 39.1%, EPSS 25.7%',
        source: src('kwtl', 'pilot/results/main.txt'),
      },
    ],
    notDone: [TODO],
    seo: {
      title: 'Knowing When to Look',
      description:
        'Ranking new CVEs on day one. 57.1% of later-attacked CVEs land in the top 5%, against 39.1% for CVSS and 25.7% for EPSS.',
    },
  },
  {
    slug: 'rootline',
    name: 'Rootline',
    line: 'An incident agent for Kubernetes that names the root cause and cites the evidence for it.',
    summary: TODO,
    tags: ['Go', 'Kafka', 'MCP', 'gRPC', 'LangGraph'],
    status: 'Public repo',
    repoUrl: repo('rootline'),
    evidence: {
      figure: '77.8%',
      claim: 'right root cause',
      baseline: '41.7% for a constant guess',
      sample: '12 incidents × 3 runs · 95% CI 56 to 97',
      source: src('rootline', 'results/final/summary.json'),
    },
    meta: [
      { label: 'Status', value: 'Public repo' },
      { label: 'Code', value: 'HXRIkumar/rootline', href: repo('rootline') },
    ],
    problem: [TODO],
    built: [TODO],
    measured: [TODO],
    results: [
      {
        measure: 'Right root cause (12 incidents × 3)',
        result: '77.8% (56 to 97)',
        baseline: '41.7% constant guess; 72.2% single agent',
        source: src('rootline', 'results/final/summary.json'),
      },
    ],
    notDone: [TODO],
    seo: {
      title: 'Rootline',
      description:
        'An incident agent for Kubernetes in Go and LangGraph. Right root cause in 77.8% of runs on 12 ITBench incidents; a constant guess gets 41.7%.',
    },
  },
  {
    slug: 'kist',
    name: 'Kist',
    line: 'A Hinglish voice agent for loan reminder calls that confirms identity before it mentions the debt.',
    summary: TODO,
    tags: ['Python', 'LiveKit', 'WebRTC', 'Sarvam'],
    status: 'Public repo',
    repoUrl: repo('kist'),
    evidence: {
      figure: '93%',
      claim: 'of held-out calls handled',
      baseline: '73% for a prompt-only agent',
      sample: 'held-out simulated scenarios · 0 of 36 wrong-person calls revealed the debt',
      source: src('kist', 'README.md'),
    },
    meta: [
      { label: 'Status', value: 'Public repo' },
      { label: 'Code', value: 'HXRIkumar/kist', href: repo('kist') },
    ],
    problem: [TODO],
    built: [TODO],
    measured: [TODO],
    results: [
      {
        measure: 'Held-out scenarios handled',
        result: '93%',
        baseline: '73%, prompt-only agent',
        source: src('kist', 'README.md'),
      },
      {
        measure: 'Debt revealed to someone else',
        result: '0 of 36',
        source: src('kist', 'results/calls-kist.json'),
      },
    ],
    notDone: [TODO],
    seo: {
      title: 'Kist',
      description:
        'A Hinglish voice agent for loan reminder calls. 93% of held-out scenarios handled against 73% for a prompt-only agent, and 0 of 36 privacy leaks.',
    },
  },
]

export function getProject(slug: string): Project | undefined {
  return projects.find((project) => project.slug === slug)
}
