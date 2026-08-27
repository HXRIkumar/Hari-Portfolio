import { HomeExperience } from '@/components/workspace/HomeExperience'
import { JourneyTimeline } from '@/components/journey/JourneyTimeline'
import { TerminalContact } from '@/components/contact/TerminalContact'

export default function HomePage() {
  return (
    <>
      {/* hero → move/enlarge → open → power-on → in-screen browser (About/Work) */}
      <HomeExperience />

      {/* Journey stays outside/below the laptop */}
      <JourneyTimeline />

      {/* Contact — a human closing statement, then the terminal */}
      <section
        id="contact"
        aria-labelledby="contact-heading"
        className="scroll-mt-24 border-t border-border/60 py-24 sm:py-32"
      >
        <div className="page-container">
          <div className="mx-auto mb-10 max-w-xl space-y-4">
            <h2 id="contact-heading" className="label-mono">Contact</h2>
            <p className="font-display text-2xl font-semibold leading-snug text-fg text-balance sm:text-[1.75rem]">
              The goal has never been building models for their own sake. It&apos;s building AI
              that reasons, stays honest, and earns a place in real work.
            </p>
            <p className="text-fg-muted">Let&apos;s build something that ships.</p>
          </div>
          <TerminalContact />
        </div>
      </section>
    </>
  )
}
