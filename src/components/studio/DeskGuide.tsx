'use client'

import Link from 'next/link'
import { ArrowRight, BookOpen, Code2, Monitor, Waypoints, X } from 'lucide-react'
import { deskStops, type DeskStop } from './desk-guide'
import type { AppId } from './desktop-model'

export function DeskGuide({ selected, onSelect, onClose, onOpenApp }: {
  selected: DeskStop
  onSelect: (stop: DeskStop) => void
  onClose: () => void
  onOpenApp: (app?: AppId) => void
}) {
  return <aside className="desk-guide" aria-label="Desk guide">
    <header className="desk-guide-header">
      <span>A few things in the studio</span>
      <button onClick={onClose} aria-label="Close desk guide"><X size={16} /></button>
    </header>
    <nav className="desk-guide-stops" aria-label="Desk discoveries">
      {deskStops.map((stop) => <button key={stop.id} aria-pressed={selected === stop.id}
        onClick={() => onSelect(stop.id)}>
        {stop.id === 'macbook' ? <Monitor size={16} /> : stop.id === 'journal' ? <BookOpen size={16} /> : stop.id === 'work' ? <Code2 size={16} /> : <Waypoints size={16} />}
        {stop.label}
      </button>)}
    </nav>
    <div className="desk-guide-story" key={selected}>
      {selected === 'macbook' ? <>
        <span className="desk-guide-eyebrow">A workspace, not a slideshow</span>
        <h2>Come on in.</h2>
        <p>Open the MacBook and make yourself at home. Browse projects, read the thinking behind them, or say hello.</p>
        <div className="desk-guide-preview" aria-hidden="true">
          <div className="guide-mini-menu"><i /><i /><i /><span>Hari’s workspace</span></div>
          <div className="guide-mini-wallpaper"><span>h.</span><div><Monitor size={14} /><BookOpen size={14} /><Code2 size={14} /></div></div>
        </div>
        <button className="desk-guide-primary" onClick={() => onOpenApp()}>Take a seat <ArrowRight size={16} /></button>
        <small>Prefer the essentials? <Link href="/work">Read the case studies</Link>.</small>
      </> : selected === 'journal' ? <>
        <span className="desk-guide-eyebrow">Notes from the build</span>
        <h2>The decisions behind the demos.</h2>
        <p>A project is more than its final screenshot. These short notes explain the trade-offs, boundaries, and lessons inside the work.</p>
        <div className="desk-note-preview">
          <span>From the journal</span>
          <p>What happens when a live event loses its connection?</p>
          <p>Where should an AI workflow stop and ask a person?</p>
          <div>Real systems. Honest limits.</div>
        </div>
        <button className="desk-guide-primary" onClick={() => onOpenApp('notes')}>Read field notes <ArrowRight size={16} /></button>
      </> : selected === 'work' ? <>
        <span className="desk-guide-eyebrow">From requirements to deployment</span>
        <h2>Ideas you can inspect.</h2>
        <p>Start with the work: the problem, the system, and the evidence behind it.</p>
        <div className="desk-work-links">
          <Link href="/work/pulsepoll"><span className="guide-project-symbol">P</span><span><strong>PulsePoll</strong><small>Live audience engagement</small></span><ArrowRight size={16} /></Link>
          <Link href="/work/retailiq"><span className="guide-project-symbol">R</span><span><strong>RetailIQ</strong><small>Retail analytics &amp; operations</small></span><ArrowRight size={16} /></Link>
        </div>
        <button className="desk-guide-primary" onClick={() => onOpenApp('projects')}>Browse all projects <ArrowRight size={16} /></button>
      </> : <>
        <span className="desk-guide-eyebrow">From a question to something useful</span>
        <h2>Make it useful.</h2>
        <p>The board is a small process study: a brief, a wireframe, and a review. The case studies show the actual decisions behind the projects.</p>
        <ol className="desk-study-prompts" aria-label="Discover, build and refine">
          <li><strong>Discover</strong><span>Understand the problem and what a useful result looks like.</span></li>
          <li><strong>Build</strong><span>Make the core path work. Keep the boundaries clear.</span></li>
          <li><strong>Refine</strong><span>Test the difficult paths. Be explicit about what still needs work.</span></li>
        </ol>
        <button className="desk-guide-primary" onClick={() => onOpenApp('notes')}>Read field notes <ArrowRight size={16} /></button>
        <small><Link href="/work">Read the case studies</Link></small>
      </>}
    </div>
    <footer><span>Made to be explored. Never required.</span><kbd>esc</kbd></footer>
  </aside>
}
