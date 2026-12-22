import type { Conversation } from '@/content/types'
import { TextLink } from '@/components/ui/TextLink'
import s from './ConversationFigure.module.css'

/** Two recorded runs of the same task, turn by turn, side by side on wide screens. */
export function ConversationFigure({ conversation }: { conversation: Conversation }) {
  const { title, opener, runs, caption, source } = conversation
  return (
    <figure className={s.figure}>
      <h3 className={s.title}>{title}</h3>
      <p className={s.opener}>
        <span className="label">Customer</span> {opener}
      </p>
      <div className={s.runs}>
        {runs.map((run) => (
          <section key={run.name} className={s.run} aria-label={run.name}>
            <h4 className={`label ${s.name}`}>{run.name}</h4>
            <ol className={s.turns}>
              {run.turns.map((t, i) => (
                <li key={i} className={s.turn} data-role={t.role}>
                  <span className={`label ${s.role}`}>{t.role}</span>
                  <span className={t.role === 'Tool' || t.role === 'Held back' ? s.mono : undefined}>{t.text}</span>
                </li>
              ))}
            </ol>
            <p className={s.end}>{run.end}</p>
          </section>
        ))}
      </div>
      <figcaption className={`small soft ${s.caption}`}>
        {caption}{' '}
        <span className="mono">
          src <TextLink href={source.href}>{source.label}</TextLink>
        </span>
      </figcaption>
    </figure>
  )
}
