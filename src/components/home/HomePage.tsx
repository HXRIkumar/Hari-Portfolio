import Link from 'next/link'
import { ArrowDown, ArrowUpRight, Mail } from 'lucide-react'
import { Github, Linkedin } from '@/components/ui/icons/BrandIcons'
import { profile } from '@/content/profile'
import { caseStudies, type CaseStudy } from '@/content/case-studies'
import { contributions } from '@/content/open-source'
import { sideProjects, skillGroups } from '@/content/more-work'
import { ScrollStory, type StoryCard } from './ScrollStory'
import './home.css'

const proof = [
  { value: '~177', label: 'production PRs across 12 repositories in six months', source: 'Xeno · FDE intern' },
  { value: '114/114', label: 'live eval runs passed, with 0 of 864 numbers ungrounded', source: 'Loop · AI agent' },
  { value: '39/39', label: 'replay-eval cases stayed grounded, behind 1,804 backend tests', source: 'Axiom · TalbotIQ' },
  { value: '15 min', label: 'per tread-pattern concept, down from 11–15 hours of manual CAD work (estimated)', source: 'ATTP · Apollo Tyres' },
]

// From Hari's career context (Dec 2026).
const path = [
  { when: 'Dec 2025 – Jan 2026', org: 'Tata Electronics, Hosur', role: 'Data Analyst Intern' },
  { when: 'Apr – Oct 2026', org: 'Apollo Tyres', role: 'R&D industry project (software)' },
  { when: 'May – Nov 2026', org: 'TalbotIQ', role: 'Software Engineering Intern (AI / Full-Stack)' },
  { when: 'Jul – Dec 2026', org: 'Xeno', role: 'Forward Deployed Engineer Intern' },
  { when: '2023 – 2027', org: 'SRM Institute of Science and Technology', role: 'B.Tech CSE · CGPA 9.08' },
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
    title: 'Own it in production',
    body: 'Every production change ships with a backup and a rollback that is ready to run. When something breaks, I find the root cause in the data, not the dashboard.',
    proof: 'Xeno · on-call & RCAs',
  },
]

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
        <section aria-label="What I learned" className="case__block">
          <h4 className="case__label">What I learned</h4>
          <p className="case__learned">{study.story.learned}</p>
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

// The story's "Skills" stop: a short list; the full map is in the Skills section.
const skills = ['LLM agents & evals', 'Customer integrations', 'Python · Java · TypeScript', 'FastAPI · Django · Spring Boot',
  'Next.js · React', 'Postgres · MySQL · StarRocks', 'Redis · RabbitMQ', 'Docker · Kubernetes', 'AWS · GCP · Terraform',
  'Langfuse · MCP · Promptfoo']

const cards: StoryCard[] = caseStudies.map(({ id, org, title, highlight, status, story }) => ({ id, org, title, highlight, status, ...story }))

export function HomePage() {
  const { email, github, linkedin } = profile.social
  return (
    <>
      <ScrollStory cards={cards} skills={skills}>
        <div className="page-container story__copy">
          <p className="label-mono hero__eyebrow">
            Hari K · Chennai, India
            <span className="hero__open"><span aria-hidden className="status__dot" /> Open to full-time roles</span>
          </p>
          <h1 id="hero-title" className="hero__title">
            <span className="hero__role">AI &amp; Forward Deployed Engineer</span>
            <span className="sr-only"> — </span>
            <span className="hero__claim">I ship LLM features and customer integrations to production.</span>
          </h1>
          <p className="hero__lede">
            Ex-FDE intern at Xeno: retail integrations, data pipelines and AI agents in production.
            Final-year CS at SRM, graduating 2027.
          </p>
          <div className="hero__actions">
            <a href="#work" className="btn btn--primary">
              See the work <ArrowDown size={16} aria-hidden />
            </a>
            <a href={`mailto:${email}`} className="btn btn--ghost">
              <Mail size={16} aria-hidden /> Email me
            </a>
            <span className="hero__icons">
              <a href={github} className="icon-link" target="_blank" rel="noopener noreferrer" aria-label="GitHub (opens in a new tab)">
                <Github size={18} aria-hidden />
              </a>
              <a href={linkedin} className="icon-link" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn (opens in a new tab)">
                <Linkedin size={18} aria-hidden />
              </a>
            </span>
          </div>
        </div>
      </ScrollStory>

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

      <section className="path" aria-labelledby="path-title">
        <div className="page-container">
          <h2 id="path-title" className="label-mono">Path so far</h2>
          <ol className="path__list">
            {path.map((step) => (
              <li key={step.org} className="path__step">
                <span className="path__when">{step.when}</span>
                <span className="path__org">{step.org}</span>
                <span className="path__role">{step.role}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="work" className="section" aria-labelledby="work-title">
        <div className="page-container">
          <header className="section__head">
            <p className="label-mono">Selected work</p>
            <h2 id="work-title" className="section__title">Five projects, problem to result.</h2>
            <p className="section__lede">
              Problem → what I built → result. Measured unless marked; confidential details stay out.
            </p>
          </header>
          {caseStudies.map((study, index) => <CaseStudyArticle key={study.id} study={study} index={index} />)}
          <p className="section__more">
            <Link href="/work">More projects — PulsePoll, RetailIQ, TalentGraph and others <ArrowUpRight size={14} aria-hidden /></Link>
          </p>
        </div>
      </section>

      <section className="section section--tint" aria-labelledby="more-title">
        <div className="page-container">
          <header className="section__head">
            <p className="label-mono">More AI work</p>
            <h2 id="more-title" className="section__title">Research, agents and NLP.</h2>
          </header>
          <ul className="more">
            {sideProjects.map((p) => (
              <li key={p.title} className="more__card">
                <p className="more__kind">{p.kind}</p>
                <h3 className="more__title">
                  <a href={p.href} target="_blank" rel="noopener noreferrer">
                    {p.title} <ArrowUpRight size={15} aria-hidden />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </h3>
                <p>{p.summary}</p>
                <ul className="stack">
                  {p.stack.map((tech) => <li key={tech}>{tech}</li>)}
                </ul>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="skills" className="section" aria-labelledby="skills-title">
        <div className="page-container">
          <header className="section__head">
            <p className="label-mono">Skills</p>
            <h2 id="skills-title" className="section__title">AI, integrations and the infrastructure under them.</h2>
            <p className="section__lede">From the work above, my internships and my own projects.</p>
          </header>
          <dl className="skills">
            {skillGroups.map((group) => (
              <div key={group.label} className="skills__group">
                <dt>{group.label}</dt>
                <dd>
                  <ul className="stack">
                    {group.items.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                </dd>
              </div>
            ))}
          </dl>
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
              I’m looking for full-time AI Engineer and Forward Deployed Engineer roles, ideally at a
              startup, and I’m open to internships that lead to one. Email is the fastest way to reach me.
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
