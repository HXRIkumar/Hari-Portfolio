import type { Project } from '@/types/content'

// Sources: the secondpass repo's README, docs/results.md and results/exam/final-*.json.
// All companies, invoices and papers in the tests are synthetic; only the UAE rules are real.
export const secondPassProject: Project = {
  slug: 'second-pass',
  title: 'Second Pass — fixes rejected tax invoices',
  tagline: 'Fixes rejected tax invoices, and writes no value it cannot prove.',
  year: '2026',
  role: 'Applied AI Engineer',
  category: 'ai',
  featured: false,
  status: 'Open source',
  primaryAction: {
    label: 'View source',
    href: 'https://github.com/HXRIkumar/secondpass',
  },
  summary:
    'An agent that corrects rejected e-invoices and may write a value only when it can show where it came from. On 248 synthetic rejected invoices it fixed 230 and wrote no false value.',
  description:
    'A tax network rejects an invoice because a detail is missing, and someone has to find the right value and resend it. I built Second Pass so that every value it writes comes with proof, a separate checker with no AI opens that proof itself, and anything it cannot prove becomes a question for a person. A named person approves before anything is sent. The test data is synthetic, built on the real UAE e-invoice rules (PINT AE 1.0.5).',
  problem:
    'An invoice comes back from the tax network because one detail is missing, for example the buyer’s licence number. An AI tool that “just fixes it” sounds like the answer, but I tested the official check first: it checks the sums, not who the buyer is. A tax number copied from a different company passed 100 times out of 100. So an agent that only tries to make the check pass can quietly put the wrong company on a real invoice, and nobody finds out.',
  solution:
    'The agent may write a value only when it can show where the value came from. A separate checker with no AI in it opens that proof itself and refuses anything it cannot confirm. What it cannot prove becomes a question for a person, and a named person approves before anything is sent. It also traces a batch of rejections back to one setup mistake, and warns before a new rule version breaks invoices that were already sent.',
  challenges: [
    {
      title: 'A check that passes the wrong company',
      problem:
        'The official check only verifies the sums, so a value from the wrong company still passes. Making the check go green is not the same as being right.',
      solution:
        'Every written value carries its source, and a checker with no AI opens that source itself. With the checker switched off, the same model fixed 197 invoices but wrote 16 false values; with it on, 230 and none.',
    },
    {
      title: 'Ask instead of guess',
      problem: 'Some missing values are not in the company’s data at all.',
      solution:
        'Those become a question for a person. In the test, 64 of the 230 fixed invoices needed a person’s answer and 166 needed nobody.',
    },
  ],
  outcomes: [
    { label: 'Fixed', value: '230 of 248 unseen synthetic invoices' },
    { label: 'False values written', value: '0 (honest range 0.0–1.5%)' },
    { label: 'Plain AI agent, same model', value: '97 fixed, 16 false values, 6 damaged' },
    { label: 'Search alone, no model', value: '181 fixed, 0 false' },
    { label: 'Model cost', value: 'About $0.0005 per invoice' },
    { label: 'Rules', value: 'Real UAE PINT AE 1.0.5' },
  ],
  proof: [
    'Final test set of 248 rejected invoices it had not seen, run once after the code was frozen.',
    'The whole project cost $3.65 in model calls (5,528 calls), under a $5 limit I set.',
  ],
  limitations: [
    'Test data is synthetic: the companies, invoices and papers are made up; only the UAE e-invoice rules are real. No real company’s invoice has gone through it.',
    '64 of the 230 fixed invoices needed a person’s answer, which the test supplies from an answer key. It also asks too often: in 13 of 18 misses the answer was in the data.',
    'Zero false values in 248 is not “never”: the honest range is 0.0 to 1.5%.',
    'It proves which filed paper a value came from, not that the paper is genuine: 11 of 32 planted papers got through, and 2 of 2 forged certificates were believed.',
    'I wrote the test as well as the agent, and both test sets use the same 57 kinds of fault.',
    'Corrections are measured for the UAE only; the Peppol rule set only checks and warns.',
    'One run per setup, one low-cost model, one laptop. There is no live demo.',
  ],
  stack: ['Java 25', 'Maven', 'Saxon-HE 12.9', 'SQLite (append-only)', 'Jackson', 'gpt-6-luna', 'Python', 'GitHub Actions'],
  cover: {
    src: '/media/work/secondpass-poster.webp',
    alt: 'One rejected invoice handled by a plain AI agent, which fills in a licence from a different company, and by Second Pass, whose checker refuses the unproven value and asks a person, ending with the scores on 248 synthetic rejected invoices.',
    width: 960,
    height: 592,
  },
  gallery: [],
  links: [{ label: 'View source', href: 'https://github.com/HXRIkumar/secondpass' }],
}
