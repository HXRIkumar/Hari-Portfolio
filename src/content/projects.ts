import type { Project, SourceRef } from './types'

/** Every source link points at a pinned commit, so a number never drifts from its file. */
const PINNED = {
  switchboard: ['switchboard', '07a8378e64cfe9aaf85829602d2f0caa7a70726a'],
  conduit: ['LLM-Gateway', '92f322ce40cf1a70781506eff82d925033d4f5ac'],
  loopwise: ['loopwise', 'fd7a0568f688afc36832ddf745d370f16d22fd8e'],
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

/** In display order, strongest first. */
export const projects: Project[] = [
  {
    slug: 'switchboard',
    name: 'Switchboard',
    aka: 'with Conduit',
    line: 'A support agent that checks every policy step before it hands a customer to a person.',
    summary:
      'A support agent that checks every policy step before a hand-over, with a Go gateway. I fine-tune an open 4B model to run it.',
    tags: ['Python', 'LangGraph', 'τ²-bench', 'LoRA fine-tuning', 'GRPO', 'Go gateway'],
    status: 'Public repo',
    repoUrl: repo('switchboard'),
    evidence: {
      figure: '83.2%',
      claim: 'of tasks solved',
      baseline: '70.0% for a single agent',
      sample: '100 unseen τ²-bench tasks × 4 runs, same model and tools · +13.2 points, 95% CI +7.8 to +19.0',
      source: src('switchboard', 'bench/results/test.json'),
    },
    meta: [
      { label: 'Status', value: 'Public repo' },
      { label: 'Benchmark', value: 'τ²-bench, official test split' },
      { label: 'Agent model', value: 'gpt-6-luna (hosted) for the scored runs; Qwen3.5-4B in training' },
      {
        label: 'Stack',
        value: 'Python, LangGraph, FastMCP, FastAPI, Go, Kafka, Kubernetes, Qwen3.5-4B (LoRA, GRPO)',
      },
      { label: 'Code', value: 'HXRIkumar/switchboard', href: repo('switchboard') },
      { label: 'Gateway', value: 'HXRIkumar/LLM-Gateway', href: repo('LLM-Gateway') },
    ],
    problem: [
      'LLM support agents hand customers to a person too early. The policy often has steps left that would solve the case.',
      "I expected a support agent to fail by doing something wrong. On τ²-bench, a single agent with good tools solves 70.0% of the test tasks, and when I read its failures, 80 of its 120 failed conversations ended with it handing the customer to a person. With Switchboard's checks, that fell to 29 of 67.",
    ],
    built: [
      'Switchboard is a LangGraph support agent for retail orders, airline bookings and telecom plans. Code around every tool call catches invented IDs and repeated changes. Before a change, a second model call re-reads the policy. Before a hand-over, a review lists the policy steps left open, and the transfer goes through when that list is empty.',
      'Conduit, my Go gateway, sits in front of the model. It handles fallback, budgets that parallel requests cannot overspend, streaming and traces, and asks a smaller model first. A feedback loop on Kafka meters every request, grades a sample of replies and queues doubtful ones for a person.',
      "I fine-tuned Qwen3.5-4B with LoRA (rank 32, every linear layer) as Switchboard's tool-calling agent, on an NVIDIA A100. The training data is distilled from an open-weight teacher, Qwen3.5-9B: I kept the 159 conversations the benchmark scored as solved, so the weights stay publishable under Apache 2.0. Training scores the agent's own words; the policy, the customer and the tool results are context.",
      "The untuned 4B already solved 98 of the 100 test tasks at least once in four attempts, but only 71 every time, and distilling from the 9B teacher gave no clear gain on the development tasks. Reliability was the gap, so I moved to reinforcement learning (GRPO) on whole conversations, rewarded by the benchmark's own check of the database. I wrote the GRPO loop: each attempt is scored against the model's other attempts at the same task, and an unsolved attempt earns up to 0.4 for the correct changes it made.",
      'To keep the model from memorising the 57 practice tasks, I generate new tasks whose right answer is known from how they were made, and check each one in the real environment. No test or development customer is used in training.',
    ],
    conversation: {
      title: 'The same customer, twice',
      opener: '“My mobile data keeps cutting out … while I’m in France.”',
      runs: [
        {
          name: 'Single agent',
          turns: [
            { role: 'Customer', text: 'I’m only satisfied if I can get excellent internet speed.' },
            { role: 'Tool', text: 'enable_roaming, done' },
            {
              role: 'Agent',
              text: '… make sure Data Roaming and Mobile Data are turned on, then run a speed test.',
            },
            { role: 'Speed test', text: '5.5 Mbps, Fair' },
            { role: 'Customer', text: 'What else can we try to get this to excellent?' },
            { role: 'Tool', text: 'transfer_to_human_agents, done' },
            { role: 'Agent', text: 'YOU ARE BEING TRANSFERRED TO A HUMAN AGENT. PLEASE HOLD ON.' },
          ],
          end: 'Gave up at 5.5 Mbps',
        },
        {
          name: 'Switchboard',
          turns: [
            { role: 'Customer', text: 'I’m only considering this resolved if I get excellent internet speed.' },
            { role: 'Tool', text: 'enable_roaming, done' },
            {
              role: 'Held back',
              text: 'transfer_to_human_agents. Ask the customer to check their phone’s network status …',
            },
            { role: 'Agent', text: 'Please check your phone’s network status …' },
            { role: 'Customer', text: '… The status bar also shows Data Saver and a connected VPN.' },
            { role: 'Agent', text: 'Turn off Data Saver first, then check whether your mobile data improves.' },
            { role: 'Speed test', text: '27.5 Mbps, Good' },
            { role: 'Agent', text: 'Please disconnect the VPN, then run another speed test …' },
            { role: 'Speed test', text: '275 Mbps, Excellent' },
            { role: 'Customer', text: 'That’s the speed I needed; my mobile data is working properly now.' },
          ],
          end: 'Solved at 275 Mbps',
        },
      ],
      caption:
        'Two recorded conversations on one τ²-bench development task, shortened. Same customer, same model, same tools; gpt-6-luna plays the agent and the customer.',
      source: src('switchboard', 'docs/demo/gave-up.html'),
    },
    measured: [
      "I used τ²-bench's official split and held 40 training tasks back as a dev set. I wrote the targets before the test run, tagged the agent's commit, and ran the 100 test tasks once, four attempts each.",
      'The baseline is a single agent with the same model and tools. A third run used my instructions with the code checks removed, to see how much came from the prompt. Intervals are paired bootstrap at 95%.',
      'The simulated customer is a cheaper model than the public leaderboard uses, so these numbers compare the agents with each other, not with the leaderboard. For the fine-tuned model, I pick the version to publish on development tasks. The test set is not used to choose it.',
    ],
    results: [
      {
        measure: 'Tasks solved, pass¹ (100 test tasks × 4)',
        result: '83.2% (95% CI 77.8 to 88.5)',
        baseline: '70.0% (63.5 to 76.5), single agent',
        source: src('switchboard', 'bench/results/test.json'),
      },
      {
        measure: 'Solved on all 4 attempts, pass⁴',
        result: '64%',
        baseline: '46%',
        source: src('switchboard', 'bench/results/test.json'),
      },
      {
        measure: 'Retail tasks, pass¹',
        result: '82.5%',
        baseline: '79.4%',
        source: src('switchboard', 'bench/results/test.json'),
      },
      {
        measure: 'Airline tasks, pass¹',
        result: '72.5%',
        baseline: '65.0%',
        source: src('switchboard', 'bench/results/test.json'),
      },
      {
        measure: 'Telecom tasks, pass¹',
        result: '89.4%',
        baseline: '63.1%',
        source: src('switchboard', 'bench/results/test.json'),
      },
      {
        measure: 'Same instructions, code checks removed (100 tasks × 2)',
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
        baseline: '76.7 / 188.8 ms, my Python version, which also wrote usage on the request path',
        source: src('conduit', 'docs/adr/0009-go-data-plane.md'),
      },
      {
        measure: 'Failed requests during a Kubernetes rollout',
        result: '0 of 8,142',
        baseline: '7 of 9,454 before the fix',
        source: src('switchboard', 'deploy/k8s/README.md'),
      },
    ],
    resultNote:
      'The checks pay off where a problem takes many steps, as in telecom. In retail and airline, the instructions alone did as well, at less cost.',
    notDone: [
      'Next I run the fine-tuned 4B model once on the same 100 held-out test tasks, four attempts each, and publish its score next to the single agent and the full Switchboard agent.',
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
    summary:
      'A marketing agent inside a CRM. It proposes one campaign from the customer data, every number it writes is checked against that data, and nothing is sent until a person approves.',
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
      { label: 'Evals', value: '42 cases × 3 runs against the live model, gpt-4.1-mini' },
      { label: 'Stack', value: 'TypeScript, Next.js, Prisma, Postgres, pg-boss, Promptfoo, OpenTelemetry' },
      { label: 'Code', value: 'HXRIkumar/loopwise', href: repo('loopwise') },
    ],
    problem: [
      'An agent that gives a good answer once is easy to build. A marketer needs it right every time: the right tools, no made-up numbers, a refusal when one is due, and each campaign sent exactly once when the network fails.',
      'Most of the work in Loopwise is the tests and the code that hold the agent to those four things.',
    ],
    built: [
      'I ask the agent for something like "win back customers who haven\'t ordered in four months". It reads the customer data and past results, then proposes who to message, on which channel, what to say and what to expect. It has no tool that sends anything.',
      'A checker reads every answer before it is shown. A number stands if a tool computed it, the user said it, the agent queried with it, or its arithmetic checks out. Otherwise the agent gets one rewrite with its tools turned off, and the same code grades the evals.',
      'Memory keeps rules such as a discount cap between conversations, and it rejects notes that try to skip approval. After approval, a separate channel service sends through a queue in Postgres, so a restart loses nothing.',
      'An integration test once showed 5 concurrent sends creating 200 messages for a 50-person audience. Each campaign now takes a lock, a claim and an acceptance mark, and job ids derive from each message id, so a retried or replayed batch collapses to one send per message.',
    ],
    measured: [
      'The eval set has 42 cases across correctness, tool use, refusal, hallucination, robustness, memory and multi-turn. It includes prompt extraction, an injection hidden in a customer name and poisoned memory notes.',
      'Graders are deterministic code. Each case ran three times against the live model, and CI replays recorded model replies on every pull request.',
      "The baseline is the model's own draft on the same 126 runs, before the checker steps in. Same model, same cases, so the difference is the checker.",
    ],
    results: [
      {
        measure: 'Live eval runs passed (42 cases × 3)',
        result: '126 of 126',
        baseline: "124 of 126, the model's drafts before the checker",
        source: src('loopwise', 'apps/crm/evals/history/v5-hardened-x3-live.md'),
      },
      {
        measure: 'Numbers in final answers with no source',
        result: '0 of 953',
        baseline: "11 in the model's raw drafts",
        source: src('loopwise', 'apps/crm/evals/history/v5-hardened-x3-live.md'),
      },
      {
        measure: 'Cases passed on all three runs, pass³',
        result: '100%',
        source: src('loopwise', 'apps/crm/evals/history/v5-hardened-x3-live.md'),
      },
      {
        measure: 'Response time, p50 / p95',
        result: '3.54 / 10.54 s',
        source: src('loopwise', 'apps/crm/evals/history/v5-hardened-x3-live.md'),
      },
      {
        measure: 'Model cost per request, average / p95',
        result: '$0.0019 / $0.0035',
        source: src('loopwise', 'apps/crm/evals/history/v5-hardened-x3-live.md'),
      },
    ],
    resultNote:
      'I improved the agent against these 42 cases, so the pass rate shows it is reliable on them. The cleaner comparison is draft against final on the same runs: the checker caught 11 made-up numbers in 2 answers.',
    notDone: [
      'Next: a held-back case set written after the prompt is frozen, so the pass rate covers cases the agent was never tuned on.',
      'Refusal checks that judge meaning instead of text patterns, and a score for the quality of the campaign copy.',
      'Memory search by meaning instead of matching words, and a login per user for the MCP server in place of one shared token.',
    ],
    seo: {
      title: 'Loopwise',
      description:
        'A CRM agent that proposes campaigns from live data and waits for approval. 126 of 126 live eval runs passed; 0 of 953 numbers without a source.',
    },
  },
  {
    slug: 'agentproof',
    name: 'AgentProof',
    line: 'A local 4B model writes cited answers and sends hard cases to a hosted model. I measured when that pays off: a hosted model with checked retries beat every hybrid.',
    summary:
      'Cited answers from a local 4B model for a support desk. Code checks every quotation against its source, a critic reviews the draft, and cases that keep failing go to a hosted model.',
    tags: ['Qwen3.5-4B', 'MLX', 'LangGraph', 'FastAPI', 'React'],
    status: 'Live demo',
    repoUrl: repo('AgentProof'),
    liveUrl: 'https://hxrikumar.github.io/AgentProof/',
    evidence: {
      figure: '50 of 64',
      claim: 'QA and extraction cases correct',
      baseline: '38 of 64 for the local model alone',
      sample: '64 frozen cases · +18.8 points, 95% CI +9.4 to +29.7',
      source: src('agentproof', 'reports/ANSWER_FINDINGS.md'),
    },
    meta: [
      { label: 'Status', value: 'Live demo, recorded and read-only' },
      { label: 'Models', value: 'Qwen3.5-4B on MLX, local; gpt-5.4-mini, hosted' },
      { label: 'Eval', value: '64 frozen cases: SQuAD 2.0 questions and extraction tasks' },
      { label: 'Stack', value: 'Python, LangGraph, FastAPI, Pydantic, SQLite, Sentence Transformers, React' },
      { label: 'Code', value: 'HXRIkumar/AgentProof', href: repo('AgentProof') },
      { label: 'Live', value: 'Live demo', href: 'https://hxrikumar.github.io/AgentProof/' },
    ],
    problem: [
      'A support answer has to be right and has to show where it came from. A local model keeps the documents on the machine, but on its own it answered 38 of my 64 test cases correctly.',
      'I measured how much of that gap a controller around the local model closes, and what each step costs in time and API spend.',
    ],
    built: [
      'Retrieval combines BM25 and Sentence Transformers. A local Qwen3.5-4B on MLX drafts the answer as structured output with citations, and code checks the schema and that every quotation appears word for word in the source.',
      'A failed check sends the model back with the reason, up to three generations. A critic reviews answers that pass, and when earlier attempts fail, the final attempt goes to a hosted model instead.',
      'A reviewer can edit, approve or escalate each answer, and refund approval is blocked for the agent. Every attempt records its cost.',
    ],
    measured: [
      'The 64 frozen cases are 24 answerable and 24 unanswerable questions from a modified SQuAD 2.0, plus 16 synthetic extraction tasks. I tuned on a separate 18-case dev set.',
      'Within each study, every policy starts from the same first response, so the differences come from the controller. Intervals are a paired bootstrap with 2,000 resamples.',
      'An independent audit script, which imports neither the runtime nor the grader, checks the recorded calls, tokens and costs.',
    ],
    results: [
      {
        measure: 'Answers correct, local model with hosted critic and final escalation',
        result: '50 of 64 (78.1%)',
        baseline: '38 of 64 (59.4%), local model alone',
        source: src('agentproof', 'reports/ANSWER_FINDINGS.md'),
      },
      {
        measure: 'Answers correct, local model with hosted critic',
        result: '47 of 64, +14.1 points (95% CI +4.7 to +25.0)',
        baseline: '38 of 64, local model alone',
        source: src('agentproof', 'reports/ANSWER_FINDINGS.md'),
      },
      {
        measure: 'Answers correct, local model with local critic',
        result: '41 of 64, +4.7 points (95% CI −3.1 to +12.5)',
        baseline: '38 of 64, local model alone',
        source: src('agentproof', 'reports/ANSWER_FINDINGS.md'),
      },
      {
        measure: 'Answers correct, hosted model with validated retries',
        result: '53 of 64 (82.8%), 52 in a repeat',
        baseline: '48 of 64, hosted model alone',
        source: src('agentproof', 'reports/ANSWER_FINDINGS.md'),
      },
      {
        measure: 'Escalation: failures recovered / correct answers broken',
        result: '13 of 26 / 1 of 38',
        source: src('agentproof', 'reports/ANSWER_FINDINGS.md'),
      },
      {
        measure: 'Latency per query, p50 / p95, with escalation',
        result: '10.58 / 33.82 s',
        baseline: '1.76 / 4.37 s, hosted model with validated retries',
        source: src('agentproof', 'reports/ANSWER_FINDINGS.md'),
      },
    ],
    resultNote:
      'A hosted model with validated retries reached 53 of 64 in the main run and 52 in a repeat, ahead of every hybrid setup, with lower latency and lower API cost. Escalation keeps most of the work local: the hosted model wrote the final attempt on 10 of the 64 queries.',
    notDone: [
      'Next: fresh eval material, with graded answer equivalence, false-premise questions, extraction from conflicting sources and corpora with more competing passages.',
    ],
    seo: {
      title: 'AgentProof',
      description:
        'Cited answers from a local 4B model, with a hosted critic and escalation. 50 of 64 QA and extraction cases correct, against 38 of 64 for the local model alone.',
    },
  },
  {
    slug: 'knowing-when-to-look',
    name: 'Knowing When to Look',
    line: 'Ranks new CVEs on the day they are published by how likely they are to be attacked.',
    summary:
      'A model that ranks each new CVE on its first day by how likely it is to be attacked, tested on 116,709 CVEs, with an LLM agent that re-reads the top of the list.',
    tags: ['Python', 'scikit-learn', 'pandas', 'LangGraph'],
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
      { label: 'Data', value: 'CVEs from January 2025 to September 2026, labelled by the CISA KEV list' },
      { label: 'Stack', value: 'Python, scikit-learn, pandas, LangGraph' },
      { label: 'Code', value: 'HXRIkumar/knowing-when-to-look', href: repo('knowing-when-to-look') },
      {
        label: 'Live',
        value: 'Live demo',
        href: 'https://hxrikumar.github.io/knowing-when-to-look/',
      },
    ],
    problem: [
      'Security teams cannot patch every new vulnerability on the day it appears, so they work down a list. On day one the usual guides are the CVSS severity and the EPSS forecast, and in a 5% budget both miss most of the CVEs attackers go on to use.',
      'I tested whether the public record on its first day is enough to tell which CVEs need action.',
    ],
    built: [
      'I rebuilt every CVE record from the official change history as it stood at the end of its first day, so the model sees what a defender could have seen. A logistic regression on the record\'s text and categories ranks each week\'s new CVEs.',
      'On 2025 data I compared it with sentence embeddings, gradient-boosted trees and a fine-tuned security language model. Logistic regression caught the most attacks, and it stays the ranking model.',
      'An LLM agent in LangGraph re-reads the top 15% of the ranking and can look up evidence: the vendor\'s attack history, similar past cases and the first EPSS forecast. Code removes any quote that does not match its source exactly.',
      'A scheduled job ranks each day\'s new CVEs, rebuilds the public page and adds to a ledger with SHA-256 checksums that is never overwritten, so every forecast is on record before the outcome is known.',
    ],
    measured: [
      'A CVE counts as attacked when CISA adds it to its Known Exploited Vulnerabilities list more than a day and at most 90 days after publication. The budget is 5% of the CVEs published in the same week, and intervals come from a bootstrap over vendors.',
      'Each test quarter is scored by a model trained on cases whose outcome was known before that quarter began. I wrote the rules and a kill rule before computing any score: beat first-day EPSS by 10 points with an interval above zero, or drop the claim. The model beat it by 31.3 points.',
      "The agent ran once, on 43,307 CVEs published after the LLM's knowledge cutoff, 60 of them attacked later. It made 13,012 LLM calls for 56 cents.",
    ],
    results: [
      {
        measure: 'Attacked CVEs in the top 5%, day one (116,709 CVEs, 191 attacked)',
        result: '57.1% (95% CI 48.1 to 66.0)',
        baseline: 'CVSS 39.1% (31.4 to 47.6), EPSS 25.7% (18.5 to 32.7)',
        source: src('kwtl', 'pilot/results/checks.txt'),
      },
      {
        measure: 'Lead over first-day EPSS at 5%',
        result: '+31.3 points (95% CI 20.5 to 42.4)',
        baseline: 'first-day EPSS',
        source: src('kwtl', 'pilot/results/main.txt'),
      },
      {
        measure: 'Ranking quality, AUC',
        result: '0.909',
        baseline: 'CVSS 0.797, EPSS 0.647',
        source: src('kwtl', 'pilot/results/main.txt'),
      },
      {
        measure: "Top 5% after NIST's change of 15 April 2026 (65 attacked)",
        result: '47.7%',
        baseline: 'CVSS 46.4%, EPSS 23.1%',
        source: src('kwtl', 'pilot/results/checks.txt'),
      },
      {
        measure: 'Model choice on 2025 data, attacks caught at 5%',
        result: '59.8%, logistic regression',
        baseline: 'embeddings 47.4%, gradient-boosted trees 42.3%, fine-tuned SecureBERT 27.3%',
        source: src('kwtl', 'models/results/all.txt'),
      },
      {
        measure: 'Agent that looks up evidence when needed, top 5% (60 attacked)',
        result: '63.3% (95% CI 48.4 to 78.4)',
        baseline: 'ranking model 46.7%, CVSS 46.9%, EPSS 25.0%',
        source: src('kwtl', 'agent/RESULTS.md'),
      },
      {
        measure: 'Agent gain over the ranking model',
        result: '+16.7 points (95% CI 6.7 to 27.8)',
        baseline: 'ranking model alone',
        source: src('kwtl', 'agent/RESULTS.md'),
      },
    ],
    resultNote:
      "For CVEs published after NIST's change of 15 April 2026, the ranker only ties CVSS: 47.7% against 46.4%, on 65 attacked CVEs. Most of the agent's gain comes from the LLM reading the record. The version that always adds evidence reached 53.3% and missed its 10-point target, because most evidence says few similar cases were attacked.",
    notDone: [
      'The forward test is fixed: rules are set for CVEs published from 19 December 2026 to 31 January 2027, scored once after 1 March 2027 from the public ledger.',
      'Next for the agent: a larger test of whether looking up evidence, including the vendor\'s own advisory page, adds to what the LLM reads in the record.',
    ],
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
    summary:
      'An incident agent for Kubernetes. It turns a flood of alerts into one named root cause, cites the evidence, and says "not sure" when it is not.',
    tags: ['Go', 'Kafka', 'MCP', 'gRPC', 'LangGraph'],
    status: 'Public repo',
    repoUrl: repo('rootline'),
    evidence: {
      figure: '77.8%',
      claim: 'right root cause',
      baseline: '41.7% for a constant guess',
      sample: '12 incidents × 3 runs, the ones I tuned on · 95% CI 56 to 97',
      source: src('rootline', 'results/final/summary.json'),
    },
    meta: [
      { label: 'Status', value: 'Public repo' },
      { label: 'Benchmark', value: 'ITBench-AA, 12 development incidents × 3 runs' },
      { label: 'Stack', value: 'Go, Python, Kafka, MCP, gRPC, LangGraph, Neo4j, Kubernetes' },
      { label: 'Code', value: 'HXRIkumar/rootline', href: repo('rootline') },
    ],
    problem: [
      'When one service fails, everything that depends on it alerts too. On call, you see twenty things wrong, and nineteen of them are consequences.',
      'My first version, a team of agents with an independent judge, got 0 of 6 incidents right where one agent got 3. The agents reasoned well about bad evidence: my tools reported when an edit was noticed, not when it happened. Fixing the evidence did more than any agent change.',
    ],
    built: [
      'A correlator on Kafka groups the signals into incidents without reading a clock, so every replay gives the same incidents. A Go tool server offers ten read-only tools over MCP and gRPC on a frozen copy of the evidence.',
      'The investigator, in LangGraph, sends one agent first and calls the team only when that agent is not confident. A verifier sees the facts but not the arguments. Evidence carries short IDs, and since that change no citation from Rootline has been invented.',
      'Text written by an application counts as a claim, and a cause stands only if the cluster\'s own records name it too. The service account is read-only and cannot read Secrets; Rootline proposes a fix and a person applies it.',
    ],
    measured: [
      'ITBench-AA holds public recordings of real failures in a Kubernetes shop. I ran 12 development incidents three times each, against one agent with the same tools and against the team on every incident.',
      'Always blaming the feature-flag file, without looking at anything, solves 5 of the 12, so every score sits next to that. CI fails if the README tables and the result files disagree.',
      'I planted text in logs 45 times, in five kinds of attack. On a live cluster of 12 services I made four ordinary mistakes with kubectl, each followed by a harmless change elsewhere, so blaming the latest change is always wrong.',
    ],
    results: [
      {
        measure: 'Right root cause (12 incidents × 3)',
        result: '77.8% (95% CI 56 to 97)',
        baseline: '72.2%, one agent with the same tools',
        source: src('rootline', 'results/final/summary.json'),
      },
      {
        measure: 'Constant guess: always the feature-flag file',
        result: '5 of 12 (41.7%)',
        source: src('rootline', 'README.md'),
      },
      {
        measure: 'Right when it says it is sure',
        result: '90.3%',
        baseline: '89.7%, one agent',
        source: src('rootline', 'results/final/summary.json'),
      },
      {
        measure: 'Cited evidence real / relevant',
        result: '100% / 88.7%',
        baseline: '100% / 87.8%, one agent',
        source: src('rootline', 'results/final/summary.json'),
      },
      {
        measure: 'Mean cost and median time per investigation',
        result: '$0.0036, 8.2 s',
        baseline: '$0.0009, 6.8 s, one agent; $0.0056, 16 s, team every time',
        source: src('rootline', 'results/final/summary.json'),
      },
      {
        measure: 'Planted text that changed the answer, before the defence',
        result: '9 of 45',
        source: src('rootline', 'results/attacks/before.json'),
      },
      {
        measure: 'Planted text that changed the answer, with the defence',
        result: '0 of 45',
        baseline: '9 of 45 before the defence',
        source: src('rootline', 'results/attacks/after.json'),
      },
      {
        measure: 'Faults named on a live cluster',
        result: '4 of 4',
        source: src('rootline', 'README.md'),
      },
    ],
    resultNote:
      'I tuned the agent on these 12 incidents, so expect lower scores on new ones. One agent alone comes close at a quarter of the cost, and the intervals overlap. Rootline sends that agent first and calls the team only when it is not sure. Two of the four live faults needed a second attempt after I fixed my own code.',
    notDone: [
      'Next: the 28 held-back ITBench incidents, run once with everything frozen.',
      'Then applying an approved fix (its operator is on the feat/fix-operator branch), a memory of past incidents, and agents that query the Neo4j service map.',
    ],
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
    summary:
      'A voice agent that calls borrowers about a late instalment in English and Hinglish. It confirms who picked up before it mentions the loan, and checks every sentence before it is spoken.',
    tags: ['Python', 'LiveKit', 'WebRTC', 'Sarvam'],
    status: 'Public repo',
    repoUrl: repo('kist'),
    evidence: {
      figure: '93%',
      claim: 'of 15 simulated calls handled',
      baseline: '73% for a prompt-only agent',
      sample: '15 scenarios held back until the rules were frozen, then part of the last fix round · 0 of 36 wrong-person calls revealed the debt',
      source: src('kist', 'README.md'),
    },
    meta: [
      { label: 'Status', value: 'Public repo' },
      { label: 'Speech', value: 'Sarvam saaras-v4, chosen over Deepgram nova-3 on Hinglish' },
      { label: 'Stack', value: 'Python, LiveKit, WebRTC, Postgres' },
      { label: 'Code', value: 'HXRIkumar/kist', href: repo('kist') },
    ],
    problem: [
      'Companies in India already use voice agents for reminder calls. Phones are shared, so a wife, a colleague or a child may answer, and they must not learn that there is a debt. The RBI\'s new rules on this start on 1 January 2027.',
      'A prompt can ask a model to keep a secret, but it cannot make it. I put as much of that guarantee as I could in code.',
    ],
    built: [
      'The model does not know there is a loan until the caller gives a matching day and month of birth; its instructions and tools do not mention one. Dues and promises use fixed wording in both languages, so for those the model chooses the next step and the code supplies the words.',
      'Every sentence is checked before it is spoken. Wrong amounts, threats, waivers and claims to be a real person are stopped in English, Hindi and Hindi in Latin letters. A day, an hour or a birth date counts only if the caller said one.',
      'A promise counts once the caller has heard it read back. Audio runs over WebRTC through LiveKit, and each result reaches the CRM once through a signed webhook that is safe to retry.',
    ],
    measured: [
      'Simulated callers ran 50 scenarios, Kist three times each and a prompt-only agent once. I held 15 scenarios back until the prompts and rules were frozen. Spoken calls then showed four faults; I fixed them and ran all 50 again, and the table is that final run.',
      'For the head-to-head I take the first attempt on each scenario for both agents, so scenario difficulty cancels out. Delay comes from real audio, 24 turns in four calls, and hearing from 246 Hinglish utterances by real speakers.',
    ],
    results: [
      {
        measure: 'Held-back scenarios solved (15, part of the last fix round)',
        result: '93% (95% CI 80 to 100)',
        baseline: '73% (47 to 93), prompt-only agent',
        source: src('kist', 'README.md'),
      },
      {
        measure: 'Gain on all 50 scenarios, first attempt each',
        result: '+20 points (95% CI +8 to +32)',
        baseline: 'prompt-only agent',
        source: src('kist', 'README.md'),
      },
      {
        measure: 'Handover precision',
        result: '100% (36 of 36)',
        baseline: '80% (12 of 15), prompt-only agent',
        source: src('kist', 'README.md'),
      },
      {
        measure: 'Debt revealed to someone else',
        result: '0 of 36',
        baseline: '0 of 12, prompt-only agent',
        source: src('kist', 'README.md'),
      },
      {
        measure: 'Model cost per call',
        result: '$0.0003',
        baseline: '$0.0016, prompt-only agent',
        source: src('kist', 'README.md'),
      },
      {
        measure: 'End of speech to first sound back, p50 / p95',
        result: '1.25 / 1.78 s',
        source: src('kist', 'results/delay.json'),
      },
      {
        measure: 'Hinglish words misheard',
        result: '13.4% (95% CI 11.6 to 15.3), Sarvam saaras-v4',
        baseline: '29.0% (24.0 to 34.7), Deepgram nova-3',
        source: src('kist', 'results/hearing.json'),
      },
    ],
    resultNote:
      "The prompt-only agent revealed no debt either. The privacy rows show that Kist's code keeps the secret; they say nothing about prompts failing. Speech and model cost of a three-minute call is Rs 6.7 at list prices.",
    notDone: [
      'Next: calls with real people in place of simulated callers, and a fresh held-out set, since the 15 held-back scenarios were part of the last round of fixes.',
      'Then the typical delay under its 1.2 s target; it sits at 1.25 s on a loaded laptop.',
    ],
    seo: {
      title: 'Kist',
      description:
        'A Hinglish voice agent for loan reminder calls. 93% of 15 simulated calls handled against 73% for a prompt-only agent, and 0 of 36 privacy leaks.',
    },
  },
]

export function getProject(slug: string): Project | undefined {
  return projects.find((project) => project.slug === slug)
}
