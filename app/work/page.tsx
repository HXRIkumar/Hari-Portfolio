import { MoreProjects, OpenSource } from '@/components/work/More'
import { WorkList } from '@/components/work/WorkList'
import { workIntro, workSeo } from '@/content/pages'
import { pageMetadata } from '@/lib/seo/metadata'
import styles from './page.module.css'

export const metadata = pageMetadata({ ...workSeo, path: '/work' })

export default function WorkPage() {
  return (
    <>
      <div className="wrap">
        <header className={`grid ${styles.head}`}>
          <h1 className={styles.title}>Work</h1>
          <p className={`lead ${styles.intro}`}>
            {workIntro}
          </p>
        </header>
        <WorkList level="h2" />
      </div>
      <MoreProjects />
      <div className={styles.end}>
        <OpenSource />
      </div>
    </>
  )
}
