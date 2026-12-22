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
const TODO = 'TODO: write this section from the repo and the verified facts.'

/** In display order, strongest first. */
export const projects: Project[] = [
  {
    slug: 'switchboard',
    name: 'Switchboard',
    aka: 'with Conduit',
    line: 'A support agent that changes orders and checks every policy step before calling a human.',
    tags: ['LangGraph', 'τ²-bench', 'Go', 'LoRA fine-tuning'],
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
      { label: 'Benchmark', value: 'τ²-bench, 100 test tasks in retail, airline and telecom' },
      { label: 'Stack', value: 'Python, LangGraph, FastAPI, MCP, Go, Kafka, Kubernetes' },
      { label: 'Fine-tuning', value: 'Qwen3.5-4B, LoRA, NVIDIA A100' },
      { label: 'Code', value: 'HXRIkumar/switchboard', href: repo('switchboard') },
      { label: 'Gateway', value: 'HXRIkumar/LLM-Gateway', href: repo('LLM-Gateway') },
    ],
    problem: [
      'AI support agents give up too early. They hand the customer to a person while the policy still has steps left to try.',
      'On the 40 tasks I develop on, 40 of the 41 failed telecom conversations ended the same way: the agent handed the customer to a person.',
    ],
    built: [
      'Switchboard is a support agent that looks up and changes orders, flights and phone plans. Code checks every change for invented IDs and repeated changes, and a second reading of the policy judges the rest. Before any hand-over, a review lists the policy steps that are left. The agent can only transfer once nothing is left.',
      'My first version only checked changes, and it did not help: 56.2% against 58.8% for a single agent on the dev tasks. I read the failed conversations and saw that the hand-overs were the real problem, so I added the hand-over review. In the third round it solved 82.5% of the dev tasks against 65.0% for the single agent.',
      'Conduit, my gateway in Go, sits in front of the model. It handles fallback, budgets that parallel requests cannot overspend, streaming and traces, and asks a smaller model first, then a larger one if that answer is not good enough. A feedback loop on Kafka meters every request, grades a sample of replies and queues doubtful ones for a person. With its workers killed 15 times, it recorded 3,000 of 3,000 turns exactly once.',
      'I fine-tuned Qwen3.5-4B with LoRA on an NVIDIA A100: a supervised run on 158 of my own agent conversations, then a round of reinforcement learning.',
    ],
    measured: [
      'τ²-bench plays the customer, gives the agent real tools and a written policy, and checks the database afterwards. I did not write its tasks.',
      "I used the benchmark's own split and tuned on 40 of its training tasks. I wrote the targets down before the test run, tagged the agent's commit, and ran the 100 test tasks once, four attempts each. The baseline is a single agent with the same model and tools. Ranges are 95% intervals.",
      "To see how much came from the prompt, I also ran Switchboard's instructions without its checks. The simulated customer is a cheaper model than the leaderboard's, so these numbers compare the two agents with each other, not with the public leaderboard.",
    ],
    results: [
      {
        measure: 'Tasks solved, pass^1 (100 test tasks × 4)',
        result: '83.2% (78 to 88)',
        baseline: '70.0% (64 to 76), single agent',
        source: src('switchboard', 'bench/results/test.json'),
      },
      {
        measure: 'Solved 4 times out of 4, pass^4',
        result: '64.0%',
        baseline: '46.0%',
        source: src('switchboard', 'bench/results/test.json'),
      },
      {
        measure: 'Telecom tasks, pass^1',
        result: '89.4%',
        baseline: '63.1%',
        source: src('switchboard', 'bench/results/test.json'),
      },
      {
        measure: 'Same instructions without the checks, pass^1',
        result: '67.0%',
        baseline: '70.0%, single agent',
        source: src('switchboard', 'bench/results/test.json'),
      },
      {
        measure: 'Failures that were a hand-over to a person',
        result: '29 of 67',
        baseline: '80 of 120, single agent',
        source: src('switchboard', 'bench/results/test.json'),
      },
      {
        measure: 'Model cost of the agent per conversation',
        result: '$0.0028',
        baseline: '$0.0013, single agent',
        source: src('switchboard', 'bench/results/test.json'),
      },
      {
        measure: 'Conduit: added time to first token, p50 / p95, 64 users',
        result: '1.7 / 6.0 ms',
        baseline: '76.7 / 188.8 ms, Python version',
        source: src('conduit', 'README.md'),
      },
    ],
    resultNote:
      'The checks pay off where a problem takes many steps. In retail and airline, the instructions alone did as well, at less cost.',
    notDone: [
      "The fine-tuned model's score on the test split is the next result to publish. I have not run it on the 100 test tasks yet, so no score from it appears on this page.",
    ],
    seo: {
      title: 'Switchboard',
      description:
        'A support agent that checks every policy step before handing over. 83.2% of 100 unseen τ²-bench tasks solved, against 70.0% for a single agent.',
    },
  },
  {
    slug: 'loopwise',
    name: 'Loopwise',
    line: 'A campaign agent that checks every number against the data and waits for approval.',
    tags: ['TypeScript', 'Next.js', 'Promptfoo', 'OpenTelemetry'],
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
        'A marketing agent that proposes campaigns from live data and waits for approval. 126/126 live eval runs passed; 0 of 953 numbers without a source.',
    },
  },
  {
    slug: 'agentproof',
    name: 'AgentProof',
    line: 'A local 4B model drafts cited support replies. A hosted model steps in on hard cases.',
    tags: ['Qwen3.5-4B', 'MLX', 'FastAPI', 'RAG'],
    status: 'Live demo',
    repoUrl: repo('AgentProof'),
    liveUrl: 'https://hxrikumar.github.io/AgentProof/',
    evidence: {
      figure: '50 of 64',
      claim: 'answers correct',
      baseline: '38 of 64 for the local model alone',
      sample: '+18.8 points, 95% CI +9.4 to +29.7',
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
        'Cited support replies from a local 4B model, with a hosted critic and escalation. 50/64 tasks correct, up from 38/64 for the local model alone.',
    },
  },
  {
    slug: 'knowing-when-to-look',
    name: 'Knowing When to Look',
    line: "Ranks each day's new CVEs on day one and tests when an agent should read more.",
    tags: ['LangGraph', 'scikit-learn', 'llama.cpp'],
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
        'Ranking new CVEs on day one. Catches 57.1% of later-exploited CVEs in the top 5%, against 39.1% for CVSS and 25.7% for EPSS.',
    },
  },
  {
    slug: 'rootline',
    name: 'Rootline',
    line: 'An incident agent for Kubernetes that names the root cause with its evidence.',
    tags: ['Go', 'Kafka', 'MCP', 'LangGraph'],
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
        'An incident agent for Kubernetes in Go and LangGraph. Names the right root cause in 77.8% of 12 ITBench incidents; a constant guess gets 41.7%.',
    },
  },
  {
    slug: 'kist',
    name: 'Kist',
    line: "A Hinglish voice agent for loan calls that won't mention the debt until identity is confirmed.",
    tags: ['LiveKit', 'Sarvam', 'Python', 'WebRTC'],
    status: 'Public repo',
    repoUrl: repo('kist'),
    evidence: {
      figure: '93%',
      claim: 'of held-out calls handled',
      baseline: '73% for a prompt-only agent',
      sample: 'held-out scenarios · 0 of 36 wrong-person calls revealed the debt',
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
        'A Hinglish voice agent for loan repayment calls. 93% of held-out calls handled against 73% for a prompt-only agent, and 0 of 36 privacy leaks.',
    },
  },
]

export function getProject(slug: string): Project | undefined {
  return projects.find((project) => project.slug === slug)
}
