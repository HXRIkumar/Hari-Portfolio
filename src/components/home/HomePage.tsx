import Link from 'next/link'
import { ArrowDown, ArrowRight, ArrowUpRight, Mail } from 'lucide-react'
import { Github, Linkedin } from '@/components/ui/icons/BrandIcons'
import { profile } from '@/content/profile'
import { caseStudies } from '@/content/case-studies'
import { contributions } from '@/content/open-source'
import { sideProjects, skillGroups } from '@/content/more-work'
import { ScrollStory, type StoryCard } from './ScrollStory'
import { WorkCards } from './WorkCards'
import './home.css'

const proof = [
  { value: '~177', label: 'production PRs across 12 repositories in six months', source: 'Xeno · FDE intern' },
  { value: '126/126', label: 'live eval runs passed, with 0 of 953 numbers ungrounded', source: 'Loop · AI agent' },
  { value: '39/39', label: 'replay-eval cases stayed grounded, behind 1,804 backend tests', source: 'Axiom · TalbotIQ' },
  { value: '15 min', label: 'per tread-pattern concept, down from 11–15 hours of manual CAD work (estimated)', source: 'ATTP · Apollo Tyres' },
]

// From Hari's career context (Dec 2026). Most recent first; education last.
const experience = [
  { org: 'Xeno', role: 'Forward Deployed Engineer Intern', when: 'Jul – Dec 2026', logo: 'xeno' },
  { org: 'TalbotIQ', place: 'Malaysia', role: 'Software Engineering Intern · AI / Full-Stack', when: 'May – Nov 2026', logo: 'talbotiq' },
  { org: 'Apollo Tyres', role: 'R&D industry project · software', when: 'Apr – Oct 2026', logo: 'apollo-tyres' },
  { org: 'Tata Electronics', place: 'Hosur', role: 'Data Analyst Intern', when: 'Dec 2025 – Jan 2026', logo: 'tata' },
  { org: 'SRM Institute of Science and Technology', role: 'B.Tech CSE · CGPA 9.08', when: '2023 – 2027', logo: 'srm', education: true },
]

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
          <p className="label-mono hero__eyebrow">Hari K · Chennai, India</p>
          <h1 id="hero-title" className="hero__title">
            <span className="hero__role">AI &amp; Forward Deployed Engineer</span>
            <span className="sr-only"> — </span>
            <span className="hero__claim">I ship LLM features and customer integrations to production.</span>
          </h1>
          <p className="hero__lede">
            Ex-FDE intern at Xeno: retail integrations, data pipelines and AI agents in production.
            Final-year CS at SRM, graduating 2027 and looking for a full-time role.
          </p>
          <div className="hero__actions">
            <a href="#work" className="btn btn--primary">
              See the work <ArrowDown size={16} aria-hidden />
            </a>
            <a href={`mailto:${email}`} className="btn btn--ghost">
              <Mail size={16} aria-hidden /> Email me
            </a>
          </div>
          <p className="hero__links">
            <a href={linkedin} target="_blank" rel="noopener noreferrer">
              <Linkedin size={15} aria-hidden /> LinkedIn <ArrowUpRight size={13} aria-hidden />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
            <a href={github} target="_blank" rel="noopener noreferrer">
              <Github size={15} aria-hidden /> GitHub <ArrowUpRight size={13} aria-hidden />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </p>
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

      <section className="xp" aria-labelledby="xp-title">
        <div className="page-container">
          <h2 id="xp-title" className="label-mono">Experience</h2>
          <ol className="xp__list">
            {experience.map((step) => (
              <li key={step.org} className="xp__item" data-education={step.education ? '' : undefined}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/images/logos/${step.logo}.webp`} alt="" width={48} height={48} className="xp__logo"
                  loading="lazy" decoding="async" />
                <div className="xp__text">
                  <p className="xp__org">{step.org}{step.place ? <span className="xp__place"> · {step.place}</span> : null}</p>
                  <p className="xp__role">{step.role}</p>
                  <p className="xp__when">{step.education ? 'Education · ' : ''}{step.when}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="work" className="section" aria-labelledby="work-title">
        <div className="page-container">
          <header className="section__head">
            <p className="label-mono">Selected work</p>
            <h2 id="work-title" className="section__title">Five projects, and what they changed.</h2>
            <p className="section__lede">Measured unless marked. Each card opens the full case study.</p>
          </header>
          <WorkCards studies={caseStudies} />
          <p className="section__more">
            <Link href="/work">More projects — PulsePoll, RetailIQ, TalentGraph and others <ArrowUpRight size={14} aria-hidden /></Link>
          </p>
        </div>
      </section>

      <section className="section section--tint" aria-labelledby="more-title">
        <div className="page-container">
          <header className="section__head">
            <p className="label-mono">More AI work</p>
            <h2 id="more-title" className="section__title">Evals, retrieval and computer vision.</h2>
          </header>
          <ul className="more">
            {sideProjects.map((p) => (
              <li key={p.title} className="more__card">
                <p className="more__kind">{p.kind}</p>
                <h3 className="more__title">
                  {p.href.startsWith('/') ? (
                    <Link href={p.href}>{p.title} <ArrowRight size={15} aria-hidden /></Link>
                  ) : (
                    <a href={p.href} target="_blank" rel="noopener noreferrer">
                      {p.title} <ArrowUpRight size={15} aria-hidden />
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  )}
                </h3>
                <p>{p.summary}</p>
                <p className="more__metric">
                  <span className="more__value">{p.metric.value}</span>
                  <span className="more__label">{p.metric.label}</span>
                </p>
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

      <section id="open-source" className="section section--tint" aria-labelledby="oss-title">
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
