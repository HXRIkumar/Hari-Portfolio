'use client'

import { useState } from 'react'
import styles from '../../../app/demo/contentops/contentops.module.css'

const scenarios = [
  { id: 'review', label: 'Human review', hint: 'Edit the sample draft, then choose a decision.' },
  { id: 'retry', label: 'Temporary failure', hint: 'The first provider attempt fails; a bounded retry succeeds.' },
  { id: 'failure', label: 'Provider outage', hint: 'Three unsuccessful attempts route to the error workflow.' },
  { id: 'malformed', label: 'Malformed output', hint: 'An invalid draft is stopped before any destination card is created.' },
] as const
type Scenario = (typeof scenarios)[number]['id']
type Decision = 'waiting' | 'approved' | 'rejected'
const sample = 'Start with one repeatable support task. Define its input, expected output and the person who reviews exceptions.\n\nConnect the tools, test a duplicate request, then test an unavailable service. Keep the first version small enough to understand and recover.\n\nWhich repeatable task would you automate first?'

export function ContentOpsWalkthrough() {
  const [scenario, setScenario] = useState<Scenario>('review')
  const [decision, setDecision] = useState<Decision>('waiting')
  const [copy, setCopy] = useState(sample)
  const [duplicate, setDuplicate] = useState(false)
  const [editingError, setEditingError] = useState('')
  const ready = scenario === 'retry' || (scenario === 'review' && decision === 'approved')
  const failed = scenario === 'failure' || scenario === 'malformed'
  const rejected = scenario === 'review' && decision === 'rejected'
  const status = ready ? 'Ready to publish' : failed ? 'Failed · no delivery' : rejected ? 'Rejected · no delivery' : 'Awaiting human review'
  const events = ['Brief validated; request ID claimed']
  if (scenario === 'failure') events.push('Generation attempt 1: simulated HTTP 503', 'Generation attempt 2: simulated HTTP 503', 'Generation attempt 3: simulated HTTP 503', 'Retries exhausted → error workflow records failure')
  else if (scenario === 'malformed') events.push('Generation returns invalid sample output', 'Draft schema rejects missing title/content', 'Error recorded; no Notion card created')
  else {
    if (scenario === 'retry') events.push('Generation attempt 1: simulated HTTP 503', 'Generation attempt 2: valid draft')
    else events.push('Draft generated; schema validated')
    events.push(scenario === 'review' ? 'Quality policy requires human review' : 'Quality policy passes; approval requirement disabled for this fixture', 'Draft card created')
    if (scenario === 'review') {
      events.push('Reviewer notified; n8n Wait pauses execution')
      if (decision !== 'waiting') events.push(decision === 'approved' ? 'Human approval recorded with edited copy' : 'Human rejection recorded', 'Wait resumed; stored decision read')
    }
    if (ready) events.push('Final gate authorizes delivery', 'Final copy and Ready status updated together', 'Ready notification recorded')
    if (rejected) events.push('Card closed as Rejected; no Ready update')
  }
  if (duplicate) events.push('Same request ID submitted again → duplicate suppressed')

  function reset(next: Scenario) {
    setScenario(next); setDecision('waiting'); setCopy(sample); setDuplicate(false); setEditingError('')
  }
  function approve() {
    if (copy.trim().length < 20) { setEditingError('Please keep at least 20 characters in the reviewed copy.'); return }
    setCopy(copy.trim()); setEditingError(''); setDecision('approved')
  }

  return (
    <section aria-label="Interactive sample workflow">
      <div className={styles.scenarios} aria-label="Choose a sample scenario">
        {scenarios.map(item => <button key={item.id} type="button" aria-pressed={scenario === item.id} onClick={() => reset(item.id)}>{item.label}</button>)}
      </div>
      <p className={styles.hint}>{scenarios.find(item => item.id === scenario)?.hint}</p>
      <div className={styles.workbench}>
        <section className={styles.panel} aria-labelledby="draft-heading">
          <div className={styles.panelHeading}><h2 id="draft-heading">The sample draft</h2><span>01 / INPUT + REVIEW</span></div>
          <div className={styles.body}>
            <p className={styles.small}>BRIEF / LINKEDIN / SMALL SOFTWARE TEAMS</p>
            <h3>Reduce repetitive support work</h3>
            {failed ? <div className={styles.failed}><strong>No publishable draft.</strong><p>{scenario === 'failure' ? 'The provider stayed unavailable after three attempts.' : 'The generated response did not match the required schema.'}</p><p>The failure is recorded instead of being treated as a success.</p></div> : <>
              <label htmlFor="reviewed-copy">Reviewed copy</label>
              <textarea id="reviewed-copy" value={copy} maxLength={12000} onChange={e => setCopy(e.target.value)} readOnly={scenario !== 'review' || decision !== 'waiting'} rows={10} />
              {scenario === 'review' && decision === 'waiting' && <div className={styles.actions}><button type="button" onClick={approve}>Approve sample</button><button type="button" className={styles.secondary} onClick={() => { setEditingError(''); setDecision('rejected') }}>Reject sample</button></div>}
              {editingError && <p className={styles.error} role="alert">{editingError}</p>}
            </>}
            <p className={styles.small}>No text leaves your browser. Reloading resets this illustration.</p>
          </div>
        </section>
        <section className={styles.panel} aria-labelledby="decision-heading">
          <div className={styles.panelHeading}><h2 id="decision-heading">Decision trail</h2><span>02 / SAMPLE STATES</span></div>
          <div className={styles.body}>
            <p className={`${styles.status} ${ready ? styles.ready : failed || rejected ? styles.closed : ''}`} role="status">{status}</p>
            <ol className={styles.timeline}>{events.map((event, index) => <li key={event}><span>{String(index + 1).padStart(2, '0')}</span>{event}</li>)}</ol>
            <button className={styles.textButton} type="button" onClick={() => setDuplicate(true)} disabled={duplicate}>Try the same request ID again</button>
            <button className={styles.textButton} type="button" onClick={() => reset(scenario)}>Reset sample</button>
          </div>
        </section>
      </div>
    </section>
  )
}
