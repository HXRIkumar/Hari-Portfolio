import { Fragment } from 'react'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { profile } from '@/content/profile'
import { featuredStudies, storyStudies } from '@/content/featured'
import {
  contact, education, experience, hero, moreWorkSection, openSourceSection, skillsLine, skillsSection, workSection,
} from '@/content/home'
import { contributions } from '@/content/open-source'
import { sideProjects } from '@/content/more-work'
import { ScrollStory, type StoryCard } from './ScrollStory'
import { WorkCards } from './WorkCards'
import { Reveal } from './Reveal'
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
            <a href={hero.primary.href} className="btn btn--primary">{hero.primary.label}</a>
            <a href={`mailto:${email}`} className="text-link">{hero.secondary.label}</a>
          </div>
        </div>
      </ScrollStory>

      <section id="work" className="section" aria-labelledby="work-title">
        <div className="page-container">
          <header className="section__head">
            <h2 id="work-title" className="section__title">{workSection.title}</h2>
            <p className="section__lede">{workSection.sub}</p>
          </header>
          <WorkCards studies={featuredStudies} />
          <p className="section__more">
            <Link href="/work">More projects <ArrowRight size={15} aria-hidden /></Link>
          </p>
        </div>
      </section>

      <section id="experience" className="section xp" aria-labelledby="xp-title">
        <div className="page-container">
          <h2 id="xp-title" className="section__title">Experience</h2>
          <ol className="xp__list">
            {experience.map((step) => (
              <li key={step.org} className="xp__item" data-reveal="">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/images/logos/${step.logo}.webp`} alt="" width={40} height={40} className="xp__logo"
                  loading="lazy" decoding="async" />
                <div className="xp__text">
                  <p className="xp__org">
                    {step.href ? <Link href={step.href}>{step.org}</Link> : step.org}
                    {step.place ? <span className="xp__place"> · {step.place}</span> : null}
                  </p>
                  <p className="xp__role">
                    {step.role.split(' · ').map((part) => (
                      <Fragment key={part}>
                        <span className="xp__part">{part} ·</span>{' '}
                      </Fragment>
                    ))}
                    <span className="xp__part">{step.when}</span>
                  </p>
                  {step.line ? <p className="xp__line">{step.line}</p> : null}
                </div>
              </li>
            ))}
          </ol>
          <p className="xp__edu">
            {education.org} · {education.line} · {education.when}
          </p>
        </div>
      </section>

      <section className="section" aria-labelledby="more-title">
        <div className="page-container">
          <h2 id="more-title" className="section__title">{moreWorkSection.title}</h2>
          <ul className="more">
            {sideProjects.map((p) => (
              <li key={p.title} className="more__row" data-reveal="">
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
                <p className="more__line">{p.summary}</p>
                {p.note ? (
                  <>
                    <p className="more__metric">
                      <strong>{p.metric.value}</strong> {p.metric.label}
                    </p>
                    <p className="more__note">{p.note}</p>
                  </>
                ) : null}
                {p.code ? (
                  <p className="more__code">
                    <a href={p.code} target="_blank" rel="noopener noreferrer">
                      Code <ArrowUpRight size={15} aria-hidden />
                      <span className="sr-only"> for {p.title} (opens in a new tab)</span>
                    </a>
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="skills" className="section" aria-labelledby="skills-title">
        <div className="page-container">
          <h2 id="skills-title" className="section__title">{skillsSection.title}</h2>
          <p className="skills__line">
            {skillsLine.map((skill, i) => (
              <span key={skill}>
                {skill}
                {i < skillsLine.length - 1 ? '\u00a0· ' : ''}
              </span>
            ))}
          </p>
        </div>
      </section>

      <section id="open-source" className="section" aria-labelledby="oss-title">
        <div className="page-container">
          <h2 id="oss-title" className="section__title">{openSourceSection.title}</h2>
          <ul className="oss">
            {contributions.map((c) => (
              <li key={c.href} className="oss__row" data-reveal="">
                <p className="oss__project">{c.project}</p>
                <p className="oss__title">
                  <a href={c.href} target="_blank" rel="noopener noreferrer">
                    {c.title}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </p>
                <p className="oss__state">{c.state}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="contact" className="section contact" aria-labelledby="contact-title">
        <div className="page-container">
          <h2 id="contact-title" className="contact__title">{contact.title}</h2>
          <p className="contact__lede">{contact.line}</p>
          <div className="contact__actions">
            <a href={`mailto:${email}`} className="btn btn--primary">{contact.primary}</a>
            <a href={github} className="text-link" target="_blank" rel="noopener noreferrer">
              GitHub<span className="sr-only"> (opens in a new tab)</span>
            </a>
            <a href={linkedin} className="text-link" target="_blank" rel="noopener noreferrer">
              LinkedIn<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </div>
        </div>
      </section>
      <Reveal />
    </>
  )
}
