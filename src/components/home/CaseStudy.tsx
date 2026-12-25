import type { CaseStudy } from '@/content/case-studies'
import './home.css'

export function statusTone(status: string) {
  if (/R&D|simulated/i.test(status)) return 'amber'
  if (/production|deployed|delivered/i.test(status)) return 'mint'
  return 'blue'
}

/** The body of a full case study: Problem → What I built → Result → What I learned → Stack. */
export function CaseStudyBody({ study }: { study: CaseStudy }) {
  return (
    <div className="case__body">
      <section aria-labelledby={`${study.id}-problem`} className="case__block">
        <h2 id={`${study.id}-problem`} className="case__label">Problem</h2>
        <p>{study.problem}</p>
      </section>
      <section aria-labelledby={`${study.id}-built`} className="case__block">
        <h2 id={`${study.id}-built`} className="case__label">What I built</h2>
        <ul className="token-list">
          {study.built.map((item) => <li key={item}>{item}</li>)}
        </ul>
      </section>
      <section aria-labelledby={`${study.id}-result`} className="case__block case__result">
        <h2 id={`${study.id}-result`} className="case__label">Result</h2>
        <ul className="token-list">
          {study.result.map((item) => <li key={item}>{item}</li>)}
        </ul>
      </section>
      {study.story.learned ? (
        <section aria-labelledby={`${study.id}-learned`} className="case__block">
          <h2 id={`${study.id}-learned`} className="case__label">What I learned</h2>
          <p className="case__learned">{study.story.learned}</p>
        </section>
      ) : null}
      <section aria-labelledby={`${study.id}-stack`} className="case__block">
        <h2 id={`${study.id}-stack`} className="case__label">Stack</h2>
        <ul className="stack">
          {study.stack.map((tech) => <li key={tech}>{tech}</li>)}
        </ul>
      </section>
      {study.note ? <p className="case__note">{study.note}</p> : null}
    </div>
  )
}
