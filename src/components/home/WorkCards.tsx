import Link from 'next/link'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import type { CSSProperties } from 'react'
import type { CaseStudy } from '@/content/case-studies'
import { statusTone } from './CaseStudy'

/** Where each card's "full case study" link goes: Loop has its own richer project page. */
function detailHref(study: CaseStudy) {
  const internal = study.links?.find((link) => link.href.startsWith('/'))
  return internal?.href ?? `/case-studies/${study.id}`
}

/**
 * Selected work as a stack of cards: each one pins under the header and the next
 * slides over it (CSS sticky). Where scroll-driven animations exist, the card
 * underneath recedes as the next arrives; elsewhere they simply stack.
 */
export function WorkCards({ studies }: { studies: CaseStudy[] }) {
  return (
    <ol className="works">
      {studies.map((study, i) => {
        const source = study.links?.find((link) => link.href.startsWith('http'))
        const style = {
          '--i': i,
          '--self': `--work-${i}`,
          '--next': i < studies.length - 1 ? `--work-${i + 1}` : 'none',
        } as CSSProperties
        return (
          <li key={study.id} className="work" style={style}>
            <article className="work__card" aria-labelledby={`work-${study.id}`}>
              <header className="work__head">
                {study.logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={study.logo} alt="" width={44} height={44} className="work__logo" loading="lazy" decoding="async" />
                ) : (
                  <span className="work__logo work__logo--mono" aria-hidden>{study.org.slice(0, 1)}</span>
                )}
                <div className="work__who">
                  <p className="work__org">{study.org}</p>
                  <p className="work__meta">{study.meta}</p>
                </div>
                <p className="status work__status" data-tone={statusTone(study.status)}>
                  <span aria-hidden className="status__dot" />
                  {study.status}
                </p>
              </header>
              <div className="work__body">
                <div className="work__main">
                  <p className="work__index" aria-hidden>{String(i + 1).padStart(2, '0')} / {String(studies.length).padStart(2, '0')}</p>
                  <h3 id={`work-${study.id}`} className="work__title">{study.title}</h3>
                  <p className="work__summary">{study.summary}</p>
                  <ul className="stack work__stack">
                    {study.stack.slice(0, 6).map((tech) => <li key={tech}>{tech}</li>)}
                  </ul>
                  <p className="work__links">
                    <Link href={detailHref(study)} className="work__more">
                      Read the case study <ArrowRight size={15} aria-hidden />
                    </Link>
                    {source ? (
                      <a href={source.href} target="_blank" rel="noopener noreferrer">
                        Source <ArrowUpRight size={14} aria-hidden />
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    ) : null}
                  </p>
                </div>
                <ul className="work__metrics" aria-label="Results">
                  {study.metrics.map((metric) => (
                    <li key={metric.value + metric.label}>
                      <span className="work__value">{metric.value}</span>
                      <span className="work__label">{metric.label}</span>
                    </li>
                  ))}
                </ul>
              </div>
              {study.note ? <p className="work__note">{study.note}</p> : null}
            </article>
          </li>
        )
      })}
    </ol>
  )
}
