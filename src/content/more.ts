import type { Contribution, Mention } from './types'

/** Projects that get one line, in display order. */
export const mentions: Mention[] = [
  {
    name: 'PulsePoll',
    line: 'Real-time polls in Go, MongoDB and Redis. In the integration test, 100 concurrent voters leave exactly 100 stored votes.',
    href: 'https://github.com/HXRIkumar/pulsepoll',
  },
  {
    name: 'Checkmate',
    line: "A packing-station camera that checks each scanned item goes into the right customer's bag. On real footage it caught 3 of 3 wrong-bag placements; scan counts caught 0.",
    href: 'https://github.com/HXRIkumar/checkmate',
  },
  {
    name: 'talentgraph-ai',
    line: "Résumé analysis that reports a skill when it finds it in the text. A CI job fails the build if the UI shows a number the API didn't return.",
    href: 'https://github.com/HXRIkumar/talentgraph-ai',
  },
  {
    name: 'Leadscout',
    line: "A command-line tool that reads a company's public pages and writes a research brief. Any claim it can't quote word for word is dropped. On the 26 hand-labelled pages I tuned it on, precision went from 10.5% to 92.3%.",
    href: 'https://github.com/HXRIkumar/Leadscout',
  },
]

/** Upstream pull requests to LLM tooling, with their exact public state. */
export const contributions: Contribution[] = [
  {
    project: 'promptfoo',
    repo: 'promptfoo/promptfoo',
    title: 'fix(assertions): preserve JavaScript grader method receivers',
    href: 'https://github.com/promptfoo/promptfoo/pull/12391',
    state: 'In review',
    what: 'JavaScript graders written as class methods lost their `this` binding. I fixed it across the CJS, ESM, TypeScript and VM loaders.',
    proof: '17 loader cases and 4 compiled-CLI smoke tests; the reproduction went from 5 failing to 7 of 7 passing.',
  },
  {
    project: 'instructor',
    repo: '567-labs/instructor',
    title: 'fix(genai): preserve generation options without a response model',
    href: 'https://github.com/567-labs/instructor/pull/3011',
    state: "My fix shipped in v1.18 through the maintainers' #3056",
    what: 'Gemini calls without a response model dropped `max_tokens` and `temperature`.',
    proof: "14 regression tests. The maintainers' v1.18 batch PR lists it as superseding mine.",
  },
]
