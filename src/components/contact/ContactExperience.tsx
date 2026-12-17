'use client'

import { useId, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowUpRight, BriefcaseBusiness, Check, Copy, Mail, MessageCircle, PenLine, X } from 'lucide-react'
import { Github, Linkedin } from '@/components/ui/icons/BrandIcons'
import { profile } from '@/content/profile'
import './contact.css'

type Conversation = 'role' | 'project' | 'hello'
type Draft = { subject: string; message: string }

const conversations = [
  { id: 'role', label: 'A role', icon: BriefcaseBusiness },
  { id: 'project', label: 'A project', icon: PenLine },
  { id: 'hello', label: 'Just hello', icon: MessageCircle },
] as const

const initialDrafts: Record<Conversation, Draft> = {
  role: {
    subject: 'Let’s talk about a role',
    message: 'Hi Hari,\n\nI came across your portfolio and would like to talk about a role.\n\nTeam and role:\nWhat we’re building:\nA useful next step:\n\nBest,',
  },
  project: {
    subject: 'A project to explore together',
    message: 'Hi Hari,\n\nI have a project I’d like to discuss.\n\nThe problem:\nWhat exists today:\nTimeline and scope:\nWhat a good outcome looks like:\n\nBest,',
  },
  hello: {
    subject: 'Hello from your portfolio',
    message: 'Hi Hari,\n\nI was exploring your work and wanted to say hello.\n\n',
  },
}

export interface ContactExperienceProps {
  /** The host owns modal/window semantics, focus trapping and the close lifecycle. */
  context?: 'page' | 'dialog' | 'desktop'
  onClose?: () => void
  headingId?: string
}

/** One contact surface for the studio, its Mail window and the crawlable route.
 * Drafts exist only in component memory. Nothing is posted, persisted or sent here. */
export function ContactExperience({ context = 'page', onClose, headingId }: ContactExperienceProps) {
  const id = useId()
  const titleId = headingId ?? `${id}-title`
  const [conversation, setConversation] = useState<Conversation>('role')
  const [drafts, setDrafts] = useState(initialDrafts)
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const draft = drafts[conversation]
  const Heading = context === 'page' ? 'h1' : 'h2'
  const emailHref = `mailto:${profile.social.email}?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.message)}`

  function updateDraft(field: keyof Draft, value: string) {
    setDrafts(current => ({ ...current, [conversation]: { ...current[conversation], [field]: value } }))
  }

  async function copyEmail() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(profile.social.email)
      setCopyState('copied')
    } catch {
      setCopyState('failed')
    }
  }

  return (
    <section className={`contact-experience contact-experience--${context}`} aria-labelledby={titleId}>
      {context === 'page' ? (
        <header className="contact-route-header">
          <Link href="/" prefetch={false} className="contact-home" aria-label="Back to Hari’s studio">
            <span className="contact-wordmark" aria-hidden>h<span>.</span></span>
            <span>Hari’s studio</span>
          </Link>
          <Link href="/workspace" prefetch={false} className="contact-back"><ArrowLeft size={15} aria-hidden /> Back to the room</Link>
        </header>
      ) : null}

      {onClose ? (
        <button type="button" className="contact-close" onClick={onClose} aria-label="Close conversation">
          <X size={18} aria-hidden />
        </button>
      ) : null}

      <div className="contact-layout">
        <div className="contact-introduction">
          <p className="contact-eyebrow">From your desk to mine</p>
          <Heading id={titleId} tabIndex={-1} className="contact-title">Have something<br />{' '}in mind?</Heading>
          <p className="contact-description">A role to explore. A product to build. A question about the work. I’d like to hear it.</p>

          <div className="contact-person">
            <span className="contact-person-mark" aria-hidden>h<span>.</span></span>
            <div><strong>{profile.name}</strong><span>{profile.roles[0]}</span><span>{profile.location} · UTC +5:30</span></div>
          </div>

          <div className="contact-networks" aria-label="Find Hari online">
            <a href={profile.social.github} target="_blank" rel="noopener noreferrer"><Github size={16} /> GitHub <ArrowUpRight size={13} aria-hidden /><span className="sr-only"> (opens in a new tab)</span></a>
            <a href={profile.social.linkedin} target="_blank" rel="noopener noreferrer"><Linkedin size={16} /> LinkedIn <ArrowUpRight size={13} aria-hidden /><span className="sr-only"> (opens in a new tab)</span></a>
          </div>
          {context === 'page' ? <Link className="contact-work-link" href="/work" prefetch={false}>Prefer to look around first? View selected work <ArrowUpRight size={14} aria-hidden /></Link> : null}
        </div>

        <div className="contact-correspondence">
          <div className="contact-sheet">
            <div className="contact-sheet-bar"><span><Mail size={16} aria-hidden /> New conversation</span><span className="contact-draft-label">Your draft</span></div>
            <div className="contact-intents" role="group" aria-label="What would you like to discuss?">
              {conversations.map(({ id: intent, label, icon: Icon }) => (
                <button key={intent} type="button" aria-pressed={conversation === intent} onClick={() => setConversation(intent)}>
                  <Icon size={15} aria-hidden />{label}
                </button>
              ))}
            </div>

            <div className="contact-address"><span>To</span><a href={`mailto:${profile.social.email}`}><span className="contact-recipient">Hari K</span><span className="contact-email-address">{profile.social.email}</span></a></div>
            <div className="contact-subject">
              <label htmlFor={`${id}-subject`}>Subject</label>
              <input id={`${id}-subject`} autoComplete="off" maxLength={120} value={draft.subject} onChange={event => updateDraft('subject', event.target.value)} />
            </div>
            <label className="sr-only" htmlFor={`${id}-message`}>Your message</label>
            <textarea id={`${id}-message`} className="contact-message" rows={9} maxLength={1800} value={draft.message} onChange={event => updateDraft('message', event.target.value)} aria-describedby={`${id}-draft-help`} spellCheck />
            <div className="contact-sheet-footer"><span><span className="contact-private-dot" aria-hidden /> Only on this page until you open Mail</span><span>{draft.message.length}/1800</span></div>
          </div>

          <div className="contact-actions-row">
            <a className="contact-write" href={emailHref} aria-describedby={`${id}-draft-help`}>Write an email <ArrowUpRight size={17} aria-hidden /></a>
            <button type="button" className="contact-copy" onClick={() => void copyEmail()}>{copyState === 'copied' ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}{copyState === 'copied' ? 'Email copied' : 'Copy email'}</button>
          </div>
          <p id={`${id}-draft-help`} className="contact-help">Opens your email app with this draft. You review and send it there. Nothing is sent or saved by this website.</p>
          <p className="contact-copy-status" role="status" aria-live="polite">{copyState === 'copied' ? 'Email address copied.' : copyState === 'failed' ? `Copy wasn’t available. Select the address above, or email ${profile.social.email}.` : ''}</p>
          <p className="contact-privacy">Keep passwords, API keys and confidential data out of your message.</p>
        </div>
      </div>
      {context === 'page' ? <footer className="contact-route-footer"><span>A personal workspace, by Hari K.</span><Link href="/os" prefetch={false}>Open the desktop <ArrowUpRight size={14} aria-hidden /></Link></footer> : null}
    </section>
  )
}
