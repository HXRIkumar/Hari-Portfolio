import Link from 'next/link'
import { ArrowDown, ArrowUpRight, Mail } from 'lucide-react'
import { Github, Linkedin } from '@/components/ui/icons/BrandIcons'
import { profile } from '@/content/profile'
import { caseStudies, type CaseStudy } from '@/content/case-studies'
import { contributions } from '@/content/open-source'
import { HeroStage } from './HeroStage'
import './home.css'

const proof = [
  { value: '39/39', label: 'replay-eval cases stayed grounded and in scope', source: 'Axiom · TalbotIQ' },
  { value: '1,804', label: 'backend tests on an AI platform I built and deployed solo', source: 'Axiom · TalbotIQ' },
  { value: '2,360', label: 'automated tests behind a CAD automation tool', source: 'ATTP · Apollo Tyres' },
  { value: '2', label: 'upstream fixes to widely used LLM eval and structured-output libraries', source: 'Promptfoo · Instructor' },
]

const principles = [
  {
    title: 'Ground it',
    body: 'Agents read real data through narrow tools and cite the numbers they pulled. When a trace shows a model inventing figures, the architecture changes, not just the prompt.',
    proof: 'Loop · Axiom',
  },
  {
    title: 'Gate it',
    body: 'Where a mistake is expensive, the AI proposes and a person approves — enforced as a state machine and an audit log, not a checkbox.',
    proof: 'Axiom · Loop',
  },
  {
    title: 'Measure it',
    body: 'Evals and tests before release; simulations and estimates labelled as exactly that. If a model is the wrong tool, the measurement says so.',
    proof: 'Axiom evals · CHECKMATE',
  },
  {
    title: 'Make it reversible',
    body: 'Every production change ships with a verification step and a rollback that is ready to run, because customers find the bugs dashboards miss.',
    proof: 'Xeno',
  },
]

const flow = ['Prompt', 'GPU cluster', 'Transformer + retrieval + agent tools', 'Eval gate', 'Production']

function statusTone(status: string) {
  if (/R&D|simulated/i.test(status)) return 'amber'
  if (/production|deployed|delivered/i.test(status)) return 'mint'
  return 'blue'
}

function CaseStudyArticle({ study, index }: { study: CaseStudy; index: number }) {
  const headingId = `case-${study.id}`
  return (
    <article className="case" aria-labelledby={headingId}>
      <div className="case__aside">
        <p className="case__index" aria-hidden>{String(index + 1).padStart(2, '0')}</p>
        <p className="case__org">{study.org}</p>
        <h3 id={headingId} className="case__title">{study.title}</h3>
        <p className="case__meta">{study.meta}</p>
        <p className="status" data-tone={statusTone(study.status)}>
          <span aria-hidden className="status__dot" />
          {study.status}
        </p>
        <p className="case__summary">{study.summary}</p>
        <p className="case__highlight">{study.highlight}</p>
        {study.links?.length ? (
          <ul className="case__links">
            {study.links.map((link) => {
              const external = link.href.startsWith('http')
              return (
                <li key={link.href}>
                  {external ? (
                    <a href={link.href} target="_blank" rel="noopener noreferrer">
                      {link.label}
                      <ArrowUpRight size={14} aria-hidden />
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  ) : (
                    <Link href={link.href}>{link.label}<ArrowUpRight size={14} aria-hidden /></Link>
                  )}
                </li>
              )
            })}
          </ul>
        ) : null}
      </div>
      <div className="case__body">
        <section aria-label="Problem" className="case__block">
          <h4 className="case__label">Problem</h4>
          <p>{study.problem}</p>
        </section>
        <section aria-label="What I built" className="case__block">
          <h4 className="case__label">What I built</h4>
          <ul className="token-list">
            {study.built.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </section>
        <section aria-label="Result" className="case__block case__result">
          <h4 className="case__label">Result</h4>
          <ul className="token-list">
            {study.result.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </section>
        <section aria-label="Stack" className="case__block">
          <h4 className="case__label">Stack</h4>
          <ul className="stack">
            {study.stack.map((tech) => <li key={tech}>{tech}</li>)}
          </ul>
        </section>
        {study.note ? <p className="case__note">{study.note}</p> : null}
      </div>
    </article>
  )
}

export function HomePage() {
  const { email, github, linkedin } = profile.social
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="page-container hero__grid">
          <div className="hero__copy">
            <p className="label-mono hero__eyebrow">Hari K · Chennai, India</p>
            <h1 id="hero-title" className="hero__title">
              <span className="hero__role">AI &amp; Forward Deployed Engineer</span>
              <span className="sr-only"> — </span>
              <span className="hero__claim">I ship LLM features to production.</span>
            </h1>
            <p className="hero__lede">
              Forward Deployed Engineer intern at Xeno and final-year computer science student at SRM
              (graduating 2027).
              I turn messy requirements into AI systems that hold up with real users: grounded agents,
              human approval where mistakes are expensive, evals before release, and a rollback for
              every change.
            </p>
            <div className="hero__actions">
              <a href="#work" className="btn btn--primary">
                See the case studies <ArrowDown size={16} aria-hidden />
              </a>
              <a href={`mailto:${email}`} className="btn btn--ghost">
                <Mail size={16} aria-hidden /> Email me
              </a>
              <a href={github} className="icon-link" target="_blank" rel="noopener noreferrer" aria-label="GitHub (opens in a new tab)">
                <Github size={18} aria-hidden />
              </a>
              <a href={linkedin} className="icon-link" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn (opens in a new tab)">
                <Linkedin size={18} aria-hidden />
              </a>
            </div>
          </div>
          <figure className="hero__stage-wrap">
            <HeroStage />
            <figcaption className="hero__flow">
              <span className="sr-only">The scene shows one request moving through an AI system: </span>
              {flow.map((step, i) => (
                <span key={step} className="hero__flow-step">
                  {i > 0 && <span aria-hidden className="hero__flow-arrow">→</span>}
                  {step}
                </span>
              ))}
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="proof" aria-label="Evidence at a glance">
        <ul className="page-container proof__grid">
          {proof.map((item) => (
            <li key={item.value + item.source} className="proof__item">
              <span className="proof__value">{item.value}</span>
              <span className="proof__label">{item.label}</span>
              <span className="proof__source">{item.source}</span>
            </li>
          ))}
        </ul>
      </section>

      <section id="work" className="section" aria-labelledby="work-title">
        <div className="page-container">
          <header className="section__head">
            <p className="label-mono">Selected work</p>
            <h2 id="work-title" className="section__title">Five systems, from first problem to measured result.</h2>
            <p className="section__lede">
              Each one reads Problem → What I built → Result. Numbers are measured unless they say otherwise;
              confidential details stay out.
            </p>
          </header>
          {caseStudies.map((study, index) => <CaseStudyArticle key={study.id} study={study} index={index} />)}
          <p className="section__more">
            <Link href="/work">More projects — PulsePoll, RetailIQ, TalentGraph and others <ArrowUpRight size={14} aria-hidden /></Link>
          </p>
        </div>
      </section>

      <section className="section section--tint" aria-labelledby="principles-title">
        <div className="page-container">
          <header className="section__head">
            <p className="label-mono">How I work</p>
            <h2 id="principles-title" className="section__title">Forward-deployed habits, with receipts.</h2>
          </header>
          <ul className="principles">
            {principles.map((p) => (
              <li key={p.title} className="principle">
                <h3 className="principle__title">{p.title}</h3>
                <p>{p.body}</p>
                <p className="principle__proof">Seen in: {p.proof}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="open-source" className="section" aria-labelledby="oss-title">
        <div className="page-container">
          <header className="section__head">
            <p className="label-mono">Open source</p>
            <h2 id="oss-title" className="section__title">Upstream fixes to LLM eval and structured-output tooling.</h2>
          </header>
          <ul className="oss">
            {contributions.map((c) => (
              <li key={c.href} className="oss__card">
                <p className="oss__project">{c.project} <span className="oss__repo">{c.repo}</span></p>
                <h3 className="oss__title">
                  <a href={c.href} target="_blank" rel="noopener noreferrer">
                    {c.title}
                    <ArrowUpRight size={15} aria-hidden />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </h3>
                <p className="status" data-tone={c.state.startsWith('Open') ? 'blue' : 'mint'}>
                  <span aria-hidden className="status__dot" />
                  {c.state}
                </p>
                <p>{c.what}</p>
                <p className="oss__proof">{c.proof}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="contact" className="section contact" aria-labelledby="contact-title">
        <div className="page-container">
          <div className="contact__card">
            <p className="label-mono">Contact</p>
            <h2 id="contact-title" className="contact__title">Hiring for AI or forward-deployed engineering?</h2>
            <p className="contact__lede">
              I’m looking for AI Engineer and Forward Deployed Engineer roles. Email is the fastest way to
              reach me; LinkedIn and GitHub work too.
            </p>
            <ul className="contact__links">
              <li>
                <a href={`mailto:${email}`} className="btn btn--primary"><Mail size={16} aria-hidden /> {email}</a>
              </li>
              <li>
                <a href={linkedin} className="btn btn--ghost" target="_blank" rel="noopener noreferrer">
                  <Linkedin size={16} aria-hidden /> LinkedIn<span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
              <li>
                <a href={github} className="btn btn--ghost" target="_blank" rel="noopener noreferrer">
                  <Github size={16} aria-hidden /> GitHub<span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </>
  )
}
