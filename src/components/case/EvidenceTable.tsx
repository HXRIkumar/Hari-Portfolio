import { Fragment } from 'react'
import type { ResultRow } from '@/content/types'
import { TextLink } from '@/components/ui/TextLink'
import { ScrollRegion } from './ScrollRegion'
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

const SUPERSCRIPTS = '¹²³⁴'

/** pass¹ to pass⁴ as <sup> digits: the text face has no superscript four. */
function withSuperscripts(text: string) {
  return text.split(/([¹²³⁴])/).map((part, i) =>
    i % 2 ? <sup key={i}>{SUPERSCRIPTS.indexOf(part) + 1}</sup> : part,
  )
}

/** Keeps a figure on one line and puts its confidence interval on the next. */
function withInterval(result: string) {
  const at = result.indexOf(' (95% CI')
  if (at < 0) return result
  return (
    <>
      <span className={s.figure}>{result.slice(0, at)}</span>{' '}
      <span className={s.interval}>{result.slice(at + 1)}</span>
    </>
  )
}

/** Measure | Result | Baseline | Source file. Scrolls inside its own box on narrow screens. */
export function EvidenceTable({ name, rows }: { name: string; rows: ResultRow[] }) {
  return (
    <ScrollRegion className={s.box} label={`${name} results`}>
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
              <th scope="row">{withSuperscripts(r.measure)}</th>
              <td className={s.result}>{withInterval(r.result)}</td>
              <td className={s.baseline}>{r.baseline ?? 'None'}</td>
              <td className={s.source}>
                <TextLink href={r.source.href}>{breakable(r.source.label)}</TextLink>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollRegion>
  )
}
