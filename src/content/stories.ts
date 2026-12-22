/**
 * True stories from Hari's own notes (December 2026), reworded for the site; he reviews them before release.
 * No client names, employer names, volumes or internal identifiers.
 */
export interface WorkStory {
  id: string
  title: string
  where: string
  /** Paragraphs; <mark> is applied to `mark`, which must appear in one of them. */
  text: string[]
  mark: string
  takeaway: string
}

export const workStories: WorkStory[] = [
  {
    id: 'race',
    title: 'The duplicate that only appeared under load',
    where: 'Internship, retail data platform',
    text: [
      'Product categories were sometimes created twice, in a ten-year-old codebase that a lot of other code leans on. The lock that should have stopped it did not hold when two requests arrived together.',
      'I spent more time finding out who relied on that path than writing the fix: Redis distributed locks, tested with 100 operations at once.',
    ],
    mark: 'tested with 100 operations at once',
    takeaway: 'One careless change there could have broken a lot later. Read first.',
  },
  {
    id: 'not-a-bug',
    title: 'The bug that was not a bug',
    where: 'Internship, working with an AI coding assistant',
    text: [
      'The assistant kept flagging a piece of odd logic as broken. It had read one repository. The reason lived in another one, and in the heads of the people who wrote it: it was custom behaviour for one client, and nobody had documented it.',
      'Fixing it would have broken that client in production. Now I make the assistant show proof for every claim, and I ask the people who were there.',
    ],
    mark: 'show proof for every claim',
    takeaway: 'Never assume it is a bug. Ask why it was built that way.',
  },
  {
    id: 'invented-numbers',
    title: 'Six numbers nobody could trace',
    where: 'Loop, my campaign agent',
    text: [
      'On its first eval run the agent passed 87.5% of cases and made up six figures along the way. It sounded just as sure about those as about the real ones.',
      'I added a step that checks every number against the data before a person sees it. In the last three live runs, 0 of 953 numbers were unsupported.',
    ],
    mark: '0 of 953 numbers were unsupported',
    takeaway: 'When a model invents numbers, fix the architecture, not the prompt.',
  },
]
