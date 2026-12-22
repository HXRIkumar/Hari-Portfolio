import { Fragment } from 'react'
import type { ResultRow } from '@/content/types'
import { TextLink } from '@/components/ui/TextLink'
import s from './EvidenceTable.module.css'

/** Lets a long source path wrap after a slash, never inside a name. */
function breakable(path: string) {
  return path.split('/').map((part, i, all) => (
    <Fragment key={i}>
      <span className={s.part}>{i < all.length - 1 ? `${part}/` : part}</span>
      {i < all.length - 1 ? <wbr /> : null}
    </Fragment>
  ))
}

/** Measure | Result | Baseline | Source file. Scrolls inside its own box on narrow screens. */
export function EvidenceTable({ name, rows }: { name: string; rows: ResultRow[] }) {
  return (
    // The box scrolls on a phone, so it takes focus for keyboard scrolling.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
    <div className={s.box} role="region" aria-label={`${name} results`} tabIndex={0}>
      <table className={s.table}>
        <caption className="visually-hidden">
          {name}: each result with its baseline and the file it comes from
        </caption>
        <thead>
          <tr>
            <th scope="col">Measure</th>
            <th scope="col">Result</th>
            <th scope="col">Baseline</th>
            <th scope="col">Source file</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.measure}>
              <th scope="row">{r.measure}</th>
              <td className={s.result}>{r.result}</td>
              <td className={s.baseline}>{r.baseline ?? 'None'}</td>
              <td className={s.source}>
                <TextLink href={r.source.href}>{breakable(r.source.label)}</TextLink>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
