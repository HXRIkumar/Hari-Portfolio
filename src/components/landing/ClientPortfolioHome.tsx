import Link from 'next/link'
import { ArrowRight, ArrowUpRight, Check, Mail } from 'lucide-react'
import { profile } from '@/content/profile'
import { projects } from '@/content/projects'
import { Cta } from '@/components/ui/Cta'
import { ProjectCard } from '@/components/sections/ProjectCard'
import { Reveal } from '@/components/motion/Reveal'
import { Section } from '@/components/ui/Section'

const capabilities = [
  {
    title: 'Full-stack product delivery',
    description:
      'Translate requirements into interfaces, APIs, data models, tests and a deployment path people can actually use.',
    scope: 'React / Next.js · Go · Java · Python · Node',
  },
  {
    title: 'AI & agent systems',
    description:
      'Build grounded AI features with bounded tools, explainable decisions and human approval where mistakes matter.',
    scope: 'LangGraph · RAG · provider adapters · evaluations',
  },
  {
    title: 'APIs & integrations',
    description:
      'Connect business systems through explicit contracts, authentication, validation and observable failure handling.',
    scope: 'REST · webhooks · n8n · queues · third-party APIs',
  },
  {
    title: 'Reliable data & backends',
    description:
      'Design durable state, realtime updates, retries and duplicate protection so a fast interface does not hide fragile behavior.',
    scope: 'PostgreSQL · MongoDB · Redis · RabbitMQ · AWS',
  },
]

const deliverySteps = [
  ['Frame', 'Clarify the user, business rule, constraints and proof of success.'],
  ['Build', 'Choose the smallest maintainable stack and implement the real workflow.'],
  ['Prove', 'Test happy paths, failures, accessibility and the claims shown in the UI.'],
  ['Hand over', 'Deploy with documented configuration, trade-offs and a rollback path.'],
] as const

export function ClientPortfolioHome() {
  const liveProjects = projects.filter((project) => project.status === 'Live').slice(0, 2)
  const furtherProof = projects
    .filter((project) => ['talentgraph-ai', 'leadscout', 'contentops-n8n'].includes(project.slug))

  return (
    <>
      <section className="relative overflow-hidden border-b border-border/60 pb-20 pt-32 sm:pb-28 sm:pt-40">
        <div aria-hidden className="absolute inset-0 opacity-70 [background:radial-gradient(circle_at_72%_38%,oklch(0.32_0.035_225/0.34),transparent_26%),linear-gradient(to_bottom,transparent_80%,oklch(0.11_0.004_60))]" />
        <div className="page-container relative grid items-center gap-12 lg:grid-cols-[1fr_0.72fr] lg:gap-20">
          <div>
            <p className="label-mono flex items-center gap-3 text-success">
              <span aria-hidden className="size-2 rounded-full bg-success shadow-[0_0_16px_oklch(0.8_0.1_155/0.65)]" />
              Available for scoped freelance projects
            </p>
            <h1 className="mt-7 max-w-4xl font-display text-[clamp(3rem,7vw,6.9rem)] font-black leading-[0.89] tracking-[-0.055em] text-fg">
              Software Developer
              <span className="mt-2 block font-medium text-fg-muted">&amp; AI Engineer</span>
            </h1>
            <p className="mt-8 max-w-2xl text-balance text-xl font-medium leading-relaxed text-fg sm:text-2xl">
              I take products from requirements to deployment.
            </p>
            <p className="mt-4 max-w-2xl text-pretty leading-relaxed text-fg-muted sm:text-lg">
              I build real-time applications, AI products, internal tools and integrations. My experience
              spans delivery across three organisations, from discovery and stack selection through testing
              and handover.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Cta href="#featured-work" variant="primary">
                View live work <ArrowRight size={16} aria-hidden />
              </Cta>
              <Cta href="/contact" variant="secondary">
                Discuss a project <Mail size={16} aria-hidden />
              </Cta>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
            <div className="absolute -left-6 top-8 hidden h-[calc(100%-4rem)] w-px bg-border-strong lg:block" />
            <div className="overflow-hidden rounded-[var(--radius-xl)] border border-border-strong bg-surface-1 shadow-[0_32px_90px_-38px_oklch(0_0_0/0.9)]">
              <div className="flex aspect-[4/4.15] flex-col justify-between p-8 sm:p-12">
                <span className="font-mono text-xs uppercase tracking-[0.2em] text-fg-subtle">Inside the workspace</span>
                <div>
                  <span aria-hidden className="font-display text-8xl font-black tracking-tight text-fg">h.</span>
                  <p className="mt-6 max-w-xs text-2xl font-medium leading-tight text-fg">Ideas become things you can use.</p>
                </div>
                <Link href="/os" className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-fg-muted hover:text-fg">Open Hari OS <ArrowUpRight size={16} aria-hidden /></Link>
              </div>
              <div className="grid grid-cols-4 border-t border-border bg-bg/85">
                {['REQ', 'BUILD', 'PROVE', 'SHIP'].map((step, index) => (
                  <div key={step} className="border-r border-border px-2 py-4 text-center last:border-r-0">
                    <span className="block font-mono text-[0.58rem] text-fg-subtle">0{index + 1}</span>
                    <span className="mt-1 block font-mono text-[0.66rem] font-medium tracking-[0.12em] text-fg">
                      {step}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <Section
        id="featured-work"
        eyebrow="Working products"
        title="Start with what you can try"
        intro={<p>Live links come first. Each case study separates inspected evidence from honest limits.</p>}
      >
        <ul className="grid gap-6 lg:grid-cols-2">
          {liveProjects.map((project, index) => (
            <Reveal as="li" key={project.slug} delay={index * 80}>
              <ProjectCard project={project} priority={index === 0} />
            </Reveal>
          ))}
        </ul>
        <div className="mt-6 rounded-[var(--radius-lg)] border border-border bg-surface-1/55 px-5 py-4 text-sm leading-relaxed text-fg-muted">
          Live means the public URL loaded during verification. It does not imply a paying-client deployment,
          audited security, guaranteed uptime or published load capacity.
        </div>
      </Section>

      <Section
        eyebrow="More inspectable proof"
        title="AI, automation and research tools"
        intro={<p>These are open-source builds or interactive demonstrations, labelled by their actual state.</p>}
        className="border-y border-border/60 bg-surface-1/30"
      >
        <ul className="grid gap-6 lg:grid-cols-3">
          {furtherProof.map((project, index) => (
            <Reveal as="li" key={project.slug} delay={index * 70}>
              <ProjectCard project={project} />
            </Reveal>
          ))}
        </ul>
        <div className="mt-10">
          <Cta href="/work" variant="ghost">
            See every case study <ArrowRight size={16} aria-hidden />
          </Cta>
        </div>
      </Section>

      <Section
        id="capabilities"
        eyebrow="What I can own"
        title="Organised around outcomes, not a tool wall"
        intro={<p>The technologies sit underneath the delivery responsibility, not in place of it.</p>}
      >
        <ul className="grid border-l border-t border-border sm:grid-cols-2">
          {capabilities.map((capability, index) => (
            <Reveal as="li" key={capability.title} delay={index * 55}>
              <article className="h-full border-b border-r border-border p-6 sm:p-8">
                <p className="font-mono text-xs text-accent">0{index + 1}</p>
                <h3 className="mt-5 text-xl font-semibold text-fg">{capability.title}</h3>
                <p className="mt-3 leading-relaxed text-fg-muted">{capability.description}</p>
                <p className="mt-6 font-mono text-xs leading-relaxed text-fg-subtle">{capability.scope}</p>
              </article>
            </Reveal>
          ))}
        </ul>
      </Section>

      <Section
        eyebrow="Delivery"
        title="A build is not finished at the demo"
        intro={<p>I keep the route from business requirement to evidence and handover visible.</p>}
        className="border-y border-border/60"
      >
        <ol className="grid gap-px overflow-hidden rounded-[var(--radius-lg)] border border-border bg-border md:grid-cols-4">
          {deliverySteps.map(([title, description], index) => (
            <li key={title} className="bg-bg p-6 sm:p-7">
              <p className="font-mono text-xs text-fg-subtle">0{index + 1}</p>
              <h3 className="mt-8 text-lg font-semibold text-fg">{title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-fg-muted">{description}</p>
            </li>
          ))}
        </ol>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-fg-muted">
          {['Accessible interface', 'Failure-path testing', 'Deployment notes', 'Rollback path'].map((item) => (
            <span key={item} className="inline-flex items-center gap-2">
              <Check size={15} className="text-success" aria-hidden /> {item}
            </span>
          ))}
        </div>
      </Section>

      <section className="py-20 sm:py-28" aria-labelledby="contact-cta-title">
        <div className="page-container">
          <div className="relative overflow-hidden rounded-[var(--radius-xl)] border border-border-strong bg-surface-1 px-6 py-10 sm:px-10 sm:py-14 lg:grid lg:grid-cols-[1fr_auto] lg:items-end lg:gap-12">
            <div aria-hidden className="absolute -right-24 -top-28 size-80 rounded-full bg-accent/10 blur-3xl" />
            <div className="relative max-w-3xl">
              <p className="label-mono">Paid project enquiries</p>
              <h2 id="contact-cta-title" className="mt-4 text-3xl font-bold leading-tight text-fg sm:text-5xl">
                Bring the problem, constraints and definition of done.
              </h2>
              <p className="mt-5 max-w-2xl leading-relaxed text-fg-muted">
                I’ll help turn them into a scoped build with clear milestones, evidence and handover.
                Email is the fastest way to start.
              </p>
            </div>
            <div className="relative mt-8 flex flex-col gap-3 sm:flex-row lg:mt-0 lg:flex-col">
              <Cta href={`mailto:${profile.social.email}`} variant="primary">
                Email Hari <ArrowUpRight size={16} aria-hidden />
              </Cta>
              <Link
                href="/workspace"
                className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-md)] px-5 text-sm font-medium text-fg-muted hover:bg-surface-2 hover:text-fg"
              >
                Open portfolio OS
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
