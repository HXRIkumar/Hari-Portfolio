import Link from 'next/link'
import { projects } from '@/content/projects'
import type { Project } from '@/content/types'
import { TextLink } from '@/components/ui/TextLink'
import styles from './WorkList.module.css'

type Level = 'h2' | 'h3'

/** The six projects as numbered rows. The name is an h3 under a section h2, or an h2 on /work. */
export function WorkList({ level = 'h3' }: { level?: Level }) {
  return (
    <ol className={styles.list}>
      {projects.map((project, i) => (
        <WorkRow key={project.slug} project={project} index={i + 1} level={level} />
      ))}
    </ol>
  )
}

/** Tabular digits set the decimal point too wide; it keeps its normal width. */
function withPoint(figure: string) {
  const [whole, rest] = figure.split('.')
  return rest === undefined ? (
    figure
  ) : (
    <>
      {whole}
      <span className={styles.point}>.</span>
      {rest}
    </>
  )
}

function WorkRow({ project, index, level: Heading }: { project: Project; index: number; level: Level }) {
  const { slug, name, aka, line, tags, status, evidence } = project
  const caseStudy = `/work/${slug}`
  const statusHref = status === 'Live demo' && project.liveUrl ? project.liveUrl : project.repoUrl

  return (
    <li className={`grid ${styles.row}`}>
      <span className={`mono ${styles.index}`} aria-hidden="true">
        {String(index).padStart(2, '0')}
      </span>

      <div className={styles.main}>
        <Heading className={styles.name}>
          {/* Out of the tab order: "Read the case study" below is the keyboard stop for this row. */}
          <Link href={caseStudy} tabIndex={-1}>
            {name}
            {aka ? <span className={styles.aka}> {aka}</span> : null}
          </Link>
        </Heading>
        <p className={styles.line}>{line}</p>
        <ul className={`tags ${styles.tags}`} aria-label="Stack">
          {tags.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>
      </div>

      <div className={styles.proof}>
        <p className={styles.result}>
          <span className={`figure ${styles.figure}`}>{withPoint(evidence.figure)}</span>{' '}
          <span className={styles.claim}>{evidence.claim}</span>
        </p>
        <p className={styles.vs}>
          vs {evidence.baseline} · {evidence.sample}
        </p>
        <p className={`mono ${styles.src}`}>
          <span className={styles.srcKey}>src</span>{' '}
          <a className="link" href={evidence.source.href}>
            <span className="visually-hidden">Source file: </span>
            {evidence.source.label}
          </a>
        </p>
      </div>

      <p className={styles.actions}>
        <TextLink href={caseStudy} arrow="right">
          Read the case study<span className="visually-hidden">: {name}</span>
        </TextLink>
        <TextLink href={statusHref} arrow="up-right" className={styles.status}>
          <span className="visually-hidden">{name}: </span>
          {status}
        </TextLink>
      </p>
    </li>
  )
}
