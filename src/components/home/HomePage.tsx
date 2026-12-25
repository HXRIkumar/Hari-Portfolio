import Link from 'next/link'
import { ArrowDown, ArrowRight, ArrowUpRight, Mail } from 'lucide-react'
import { Github, Linkedin } from '@/components/ui/icons/BrandIcons'
import { profile } from '@/content/profile'
import { featuredStudies, storyStudies } from '@/content/featured'
import { contact, education, experience, hero, moreWorkSection, skillsLine, skillsSection, workSection } from '@/content/home'
import { contributions } from '@/content/open-source'
import { sideProjects } from '@/content/more-work'
import { ScrollStory, type StoryCard } from './ScrollStory'
import { WorkCards } from './WorkCards'
import './home.css'

// The story's "Skills" stop: a short list; the full map is in the Skills section.
const skills = ['LLM agents & evals', 'Customer integrations', 'Python · Java · TypeScript', 'FastAPI · Django · Spring Boot',
  'Next.js · React', 'Postgres · MySQL · StarRocks', 'Redis · RabbitMQ', 'Docker · Kubernetes', 'AWS · GCP · Terraform',
  'Langfuse · MCP · Promptfoo']

const cards: StoryCard[] = storyStudies.map(({ id, org, title, highlight, status, story }) => ({
  id, org, title, highlight, status, problem: story.problem, built: story.built, learned: story.learned ?? '',
}))

export function HomePage() {
  const { email, github, linkedin } = profile.social
  return (
    <>
      <ScrollStory cards={cards} skills={skills}>
        <div className="page-container story__copy">
          <h1 id="hero-title" className="hero__title">
            <span className="hero__role">{hero.label}</span>
            <span className="sr-only"> — </span>
            <span className="hero__claim">{hero.claim}</span>
          </h1>
          <p className="hero__lede">{hero.sub}</p>
          <div className="hero__actions">
            <a href={hero.primary.href} className="btn btn--primary">
              {hero.primary.label} <ArrowDown size={16} aria-hidden />
            </a>
            <a href={`mailto:${email}`} className="btn btn--ghost">
              <Mail size={16} aria-hidden /> {hero.secondary.label}
            </a>
          </div>
        </div>
      </ScrollStory>

      <section className="xp" aria-labelledby="xp-title">
        <div className="page-container">
          <h2 id="xp-title" className="label-mono">Experience</h2>
          <ol className="xp__list">
            {experience.map((step) => (
              <li key={step.org} className="xp__item">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/images/logos/${step.logo}.webp`} alt="" width={48} height={48} className="xp__logo"
                  loading="lazy" decoding="async" />
                <div className="xp__text">
                  <p className="xp__org">
                    {step.href ? <Link href={step.href}>{step.org}</Link> : step.org}
                    {step.place ? <span className="xp__place"> · {step.place}</span> : null}
                  </p>
                  <p className="xp__role">{step.role}</p>
                  <p className="xp__when">{step.when}</p>
                  {step.line ? <p className="xp__line">{step.line}</p> : null}
                </div>
              </li>
            ))}
            <li className="xp__item" data-education="">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/images/logos/${education.logo}.webp`} alt="" width={48} height={48} className="xp__logo"
                loading="lazy" decoding="async" />
              <div className="xp__text">
                <p className="xp__org">{education.org}</p>
                <p className="xp__role">{education.line}</p>
                <p className="xp__when">Education · {education.when}</p>
              </div>
            </li>
          </ol>
        </div>
      </section>

      <section id="work" className="section" aria-labelledby="work-title">
        <div className="page-container">
          <header className="section__head">
            <h2 id="work-title" className="section__title">{workSection.title}</h2>
            <p className="section__lede">{workSection.sub}</p>
          </header>
          <WorkCards studies={featuredStudies} />
          <p className="section__more">
            <Link href="/work">More projects — PulsePoll, RetailIQ, TalentGraph and others <ArrowUpRight size={14} aria-hidden /></Link>
          </p>
        </div>
      </section>

      <section className="section section--tint" aria-labelledby="more-title">
        <div className="page-container">
          <header className="section__head">
            <h2 id="more-title" className="section__title">{moreWorkSection.title}</h2>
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
                {p.note ? <p className="more__note">{p.note}</p> : null}
                {p.code ? (
                  <p className="more__code">
                    <a href={p.code} target="_blank" rel="noopener noreferrer">
                      Code <ArrowUpRight size={14} aria-hidden /><span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </p>
                ) : null}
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
            <h2 id="skills-title" className="section__title">{skillsSection.title}</h2>
          </header>
          <p className="skills__line">{skillsLine.join(' · ')}</p>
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
            <h2 id="contact-title" className="contact__title">{contact.title}</h2>
            <p className="contact__lede">{contact.line}</p>
            <ul className="contact__links">
              <li>
                <a href={`mailto:${email}`} className="btn btn--primary"><Mail size={16} aria-hidden /> {contact.primary}</a>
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
