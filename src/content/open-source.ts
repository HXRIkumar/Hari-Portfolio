/** Upstream contributions to LLM tooling, with their exact public state. */

export interface Contribution {
  project: string
  repo: string
  title: string
  href: string
  /** Exact state — never "merged" unless GitHub says so. */
  state: string
  what: string
  proof: string
}

export const contributions: Contribution[] = [
  {
    project: 'Promptfoo',
    repo: 'promptfoo/promptfoo',
    title: 'fix(assertions): preserve JavaScript grader method receivers',
    href: 'https://github.com/promptfoo/promptfoo/pull/12391',
    state: 'Open · in review',
    what:
      'File-based JavaScript graders written as class methods lost their `this` binding, so evals failed in ways that looked like grader bugs. Added opt-in binding across the CommonJS, ESM, TypeScript and VM loaders, with docs.',
    proof: '17 loader cases + 4 compiled-CLI smoke tests; the reproduction went from 5 failing to 7/7 passing.',
  },
  {
    project: 'Instructor',
    repo: '567-labs/instructor',
    title: 'fix(genai): preserve generation options without a response model',
    href: 'https://github.com/567-labs/instructor/pull/3011',
    state: 'Fix shipped in v1.18 via maintainers’ #3056',
    what:
      'Gemini (GenAI) calls without a response model silently dropped max_tokens and temperature. Shared the option mapping between the structured and raw paths so both honour them.',
    proof:
      '14 parameterised regression tests. The maintainers re-implemented the fix in their v1.18 batch PR, which lists it as superseding mine.',
  },
]
