import Link from 'next/link'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import type { CSSProperties } from 'react'
import type { CaseStudy } from '@/content/case-studies'

/** Where each card's case-study link goes: Loop has its own richer project page. */
function detailHref(study: CaseStudy) {
  const internal = study.links?.find((link) => link.href.startsWith('/'))
  return internal?.href ?? `/case-studies/${study.id}`
}

/**
 * Selected work as a stack of cards: each one pins under the header and the next
 * slides over it (CSS sticky). Where scroll-driven animations exist, the card
 * underneath recedes as one piece; elsewhere they simply stack.
 */
export function WorkCards({ studies }: { studies: CaseStudy[] }) {
  return (
    <ol className="works">
      {studies.map((study, i) => {
        const source = study.links?.find((link) => link.href.startsWith('http'))
        const [lead, ...rest] = study.metrics
        const style = {
          '--i': i,
          '--self': `--work-${i}`,
          '--next': i < studies.length - 1 ? `--work-${i + 1}` : 'none',
        } as CSSProperties
        return (
          <li key={study.id} className="work" style={style}>
            <article className="work__card" aria-labelledby={`work-${study.id}`}>
              <div className="work__main">
                <p className="work__org">
                  {study.logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={study.logo} alt="" width={32} height={32} loading="lazy" decoding="async" />
                  ) : null}
                  {study.org}
                  <span className="work__status">{study.status}</span>
                </p>
                <h3 id={`work-${study.id}`} className="work__title">{study.title}</h3>
                <p className="work__summary">{study.summary}</p>
                <p className="work__links">
                  <Link href={detailHref(study)} className="work__more">Read the case study <ArrowRight size={17} aria-hidden /></Link>
                  {source ? (
                    <a href={source.href} target="_blank" rel="noopener noreferrer">
                      Source <ArrowUpRight size={16} aria-hidden />
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  ) : null}
                </p>
              </div>
              <ul className="work__metrics" aria-label="Results">
                <li className="work__lead"><strong>{lead.value}</strong> <span>{lead.label}</span></li>
                {rest.map((metric) => (
                  <li key={metric.value + metric.label}><strong>{metric.value}</strong> <span>{metric.label}</span></li>
                ))}
              </ul>
              <p className="work__meta">{study.meta}</p>
            </article>
          </li>
        )
      })}
    </ol>
  )
}
