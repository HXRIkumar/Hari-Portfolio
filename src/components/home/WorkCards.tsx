import Link from 'next/link'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { readMoreHref, type FeaturedStudy } from '@/content/featured'
import { workSection } from '@/content/home'
import { WorkMedia } from './WorkMedia'

/** How many projects get the full card with media; the rest are compact rows. */
const FULL = 3

function Name({ study }: { study: FeaturedStudy }) {
  return (
    <h3 className="card__name">
      {study.card.name}. <span>{study.card.line}</span>
    </h3>
  )
}

/** The card's own links (at most two), then "Read more" to its inside page, on one row. */
function Links({ study }: { study: FeaturedStudy }) {
  return (
    <p className="card__links">
      {study.card.links.map((link) => (
        <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">
          {link.label} <ArrowUpRight size={15} aria-hidden />
          <span className="sr-only"> for {study.card.name} (opens in a new tab)</span>
        </a>
      ))}
      <Link href={readMoreHref(study)}>
        {workSection.readMore} <ArrowRight size={15} aria-hidden />
        <span className="sr-only"> about {study.card.name}</span>
      </Link>
    </p>
  )
}

function Card({ study }: { study: FeaturedStudy }) {
  const { card } = study
  return (
    <article className="card" data-reveal="">
      {card.media ? (
        <WorkMedia media={card.media} />
      ) : (
        <div className="card__media card__plate" aria-hidden>
          <span>{study.org}</span>
          <strong>{card.label}</strong>
        </div>
      )}
      <Name study={study} />
      <p className="card__story">{card.story}</p>
      <p className="card__result">{card.result}</p>
      {card.second ? <p className="card__second">{card.second}</p> : null}
      {card.note ? <p className="card__note">{card.note}</p> : null}
      <Links study={study} />
      <details className="card__how">
        <summary>{workSection.howItWorks}</summary>
        <p>{card.built}</p>
        <ul>
          {card.facts.map((fact) => <li key={fact}>{fact}</li>)}
        </ul>
        <p className="card__stack">{study.stack.join(' · ')}</p>
      </details>
    </article>
  )
}

function Row({ study }: { study: FeaturedStudy }) {
  const { card } = study
  return (
    <article className="row" data-reveal="">
      <Name study={study} />
      <p className="card__result">{card.result}</p>
      {card.note ? <p className="card__note">{card.note}</p> : null}
      <Links study={study} />
    </article>
  )
}

/** The six projects: the first three as cards with media, the rest as compact rows. */
export function WorkCards({ studies }: { studies: FeaturedStudy[] }) {
  return (
    <>
      <ul className="cards">
        {studies.slice(0, FULL).map((study) => (
          <li key={study.id}><Card study={study} /></li>
        ))}
      </ul>
      <ul className="rows">
        {studies.slice(FULL).map((study) => (
          <li key={study.id}><Row study={study} /></li>
        ))}
      </ul>
    </>
  )
}
