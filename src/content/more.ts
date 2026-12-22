import type { Contribution, Mention } from './types'

/** Projects that get one line, in display order. */
export const mentions: Mention[] = [
  {
    name: 'PulsePoll',
    line: 'Real-time polls in Go, MongoDB and Redis. 100 concurrent voters, exactly 100 votes stored.',
    href: 'https://github.com/HXRIkumar/pulsepoll',
  },
  {
    name: 'Checkmate',
    line: 'A packing-station camera that checks each item goes in the right box. It caught 3 of 3 wrong placements on real footage; scan counts caught 0.',
    href: 'https://github.com/HXRIkumar/checkmate',
  },
  {
    name: 'talentgraph-ai',
    line: "Résumé analysis that only reports skills it finds in the text. CI fails the build if the UI shows a number the API didn't return.",
    href: 'https://github.com/HXRIkumar/talentgraph-ai',
  },
  {
    name: 'Leadscout',
    line: 'A local CLI that turns public company pages into cited research briefs and drops any claim it cannot quote.',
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
    state: 'Open, in review',
    what: 'Fixed JavaScript graders written as class methods losing `this`.',
    proof: '17 loader cases and 4 compiled-CLI smoke tests; the reproduction went from 5 failing to 7 of 7 passing.',
  },
  {
    project: 'instructor',
    repo: '567-labs/instructor',
    title: 'fix(genai): preserve generation options without a response model',
    href: 'https://github.com/567-labs/instructor/pull/3011',
    state: "Shipped in v1.18 through the maintainers' #3056",
    what: 'Gemini calls without a response model dropped max_tokens and temperature.',
    proof: "14 regression tests. The maintainers' v1.18 batch PR lists it as superseding mine.",
  },
]
