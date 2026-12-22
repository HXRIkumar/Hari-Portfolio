import Link from 'next/link'
import { ArrowDown, ArrowRight, ArrowUpRight, FileText } from 'lucide-react'
import { profile } from '@/content/profile'
import { RESUME_URL } from '@/content/site'
import { featuredStudies } from '@/content/case-studies'
import { contributions } from '@/content/open-source'
import { sideProjects, skillGroups } from '@/content/more-work'
import { workStories, type WorkStory } from '@/content/stories'
import { ScrollStory } from './ScrollStory'
import { WorkCards } from './WorkCards'
import './home.css'

// From Hari's résumé and career context (Dec 2026). Most recent first; education last.
const experience = [
  { org: 'Xeno', role: 'Forward Deployed Engineer Intern', when: 'Jul – Dec 2026', logo: 'xeno' },
  { org: 'TalbotIQ', role: 'Software Engineering Intern, AI and full-stack', when: 'May – Nov 2026', logo: 'talbotiq' },
  { org: 'Apollo Tyres', role: 'R&D industry project, software', when: 'Apr – Oct 2026', logo: 'apollo-tyres' },
  { org: 'Tata Electronics', role: 'Data Analyst Intern', when: 'Dec 2025 – Jan 2026', logo: 'tata' },
  { org: 'SRM Institute of Science and Technology', role: 'B.Tech, Computer Science and Engineering', when: '2023 – 2027', logo: 'srm' },
]

const projects = featuredStudies.map(({ id, short }) => ({ id, short }))

function External({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <a href={href} className={className} target="_blank" rel="noopener noreferrer">
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}

function StoryText({ story }: { story: WorkStory }) {
  return story.text.map((paragraph) => {
    const [before, after] = paragraph.split(story.mark)
    return after === undefined
      ? <p key={paragraph}>{paragraph}</p>
      : <p key={paragraph}>{before}<mark>{story.mark}</mark>{after}</p>
  })
}

export function HomePage() {
  const { email, github, linkedin } = profile.social
  return (
    <>
      <ScrollStory projects={projects}>
        <div className="page-container story__copy">
          <h1 id="hero-title" className="hero__title">
            <span className="hero__role">Hari K, AI Engineer</span>
            <span className="sr-only">: </span>
            <span className="hero__claim">I build LLM products that hold up in production.</span>
          </h1>
          <p className="hero__lede">
            Agents, retrieval and evals, and the backend underneath them. I’m a final-year computer
            science student at SRM in Chennai, looking for a <span className="nowrap">full-time</span> role.
          </p>
          <div className="hero__actions">
            <a href="#work" className="btn btn--primary">See the work <ArrowDown size={18} aria-hidden /></a>
            <a href={RESUME_URL} className="btn btn--quiet"><FileText size={18} aria-hidden /> Résumé</a>
          </div>
        </div>
      </ScrollStory>

      {/* Numbers with their sources, as a sentence instead of a row of stat boxes. */}
      <section className="proof" aria-label="Recent results">
        <div className="page-container">
          <p className="proof__text">
            My support agent solved <mark>91% of 170 graded conversations</mark>, where a single agent with
            the same tools managed 80%. My campaign agent has had <mark>0 of 953 numbers</mark> come back
            unsupported. As an intern I took about 177 pull requests to production in six months.
          </p>
          <p className="proof__sources">
            Check them:{' '}
            <External href="https://github.com/HXRIkumar/switchboard#results">support agent results</External>,{' '}
            <External href="https://github.com/HXRIkumar/loopwise/tree/main/apps/crm/evals/history">campaign agent eval history</External>
          </p>
        </div>
      </section>

      <section id="work" className="section" aria-labelledby="work-title">
        <div className="page-container">
          <header className="section__head">
            <h2 id="work-title" className="section__title">Selected work</h2>
            <p className="section__lede">Estimates and simulations say so next to the number.</p>
          </header>
          <WorkCards studies={featuredStudies} />
        </div>
      </section>

      <section id="stories" className="section section--tint" aria-labelledby="stories-title">
        <div className="page-container">
          <header className="section__head">
            <h2 id="stories-title" className="section__title">Things that broke, and what I changed</h2>
          </header>
          <ol className="stories">
            {workStories.map((story) => (
              <li key={story.id}>
                <article className="tale" aria-labelledby={`story-${story.id}`}>
                  <header>
                    <h3 id={`story-${story.id}`} className="tale__title">{story.title}</h3>
                    <p className="tale__where">{story.where}</p>
                  </header>
                  <div className="tale__text">
                    <StoryText story={story} />
                    <blockquote className="tale__takeaway"><p>{story.takeaway}</p></blockquote>
                  </div>
                </article>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section" aria-labelledby="xp-title">
        <div className="page-container">
          <h2 id="xp-title" className="section__title">Experience</h2>
          <ol className="xp">
            {experience.map((step) => (
              <li key={step.org} className="xp__item">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/images/logos/${step.logo}.webp`} alt="" width={48} height={48} className="xp__logo" loading="lazy" decoding="async" />
                <p className="xp__org">{step.org}</p>
                <p className="xp__role">{step.role}</p>
                <p className="xp__when">{step.when}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section section--flush" aria-labelledby="more-title">
        <div className="page-container split">
          <div>
            <h2 id="more-title" className="section__title section__title--small">More AI projects</h2>
            <ul className="rows">
              {sideProjects.map((p) => (
                <li key={p.title}>
                  <h3 className="rows__title">
                    {p.href.startsWith('/')
                      ? <Link href={p.href}>{p.title} <ArrowRight size={17} aria-hidden /></Link>
                      : <External href={p.href}>{p.title} <ArrowUpRight size={17} aria-hidden /></External>}
                  </h3>
                  <p>{p.summary}</p>
                  <p className="rows__fact"><strong>{p.metric.value}</strong> {p.metric.label}</p>
                </li>
              ))}
            </ul>
            <p className="section__more"><Link href="/work">All projects <ArrowRight size={17} aria-hidden /></Link></p>
          </div>
          <div id="open-source">
            <h2 className="section__title section__title--small">Open source</h2>
            <ul className="rows">
              {contributions.map((c) => (
                <li key={c.href}>
                  <h3 className="rows__title"><External href={c.href}>{c.project} <ArrowUpRight size={17} aria-hidden /></External></h3>
                  <p><code>{c.title}</code></p>
                  <p>{c.what}</p>
                  <p className="rows__fact"><strong>{c.state}</strong></p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="skills" className="section section--flush" aria-labelledby="skills-title">
        <div className="page-container">
          <h2 id="skills-title" className="section__title section__title--small">What I work with</h2>
          <dl className="skills">
            {skillGroups.map((group) => (
              <div key={group.label}>
                <dt>{group.label}</dt>
                <dd>{group.items.join(', ')}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="contact" className="section contact" aria-labelledby="contact-title">
        <div className="page-container">
          <h2 id="contact-title" className="contact__title">Building something with LLMs? Write to me.</h2>
          <p className="contact__lede">
            I’m looking for a full-time AI engineering role, and I’m open to an internship that leads to one.
          </p>
          <p className="contact__email"><a href={`mailto:${email}`}>{email}</a></p>
          <ul className="contact__links">
            <li><a href={RESUME_URL}>Résumé (PDF)</a></li>
            <li><External href={linkedin}>LinkedIn</External></li>
            <li><External href={github}>GitHub</External></li>
          </ul>
        </div>
      </section>
    </>
  )
}
