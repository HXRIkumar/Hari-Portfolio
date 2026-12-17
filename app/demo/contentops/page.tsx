import Link from 'next/link'
import { buildMetadata } from '@/lib/seo/metadata'
import { ContentOpsWalkthrough } from '@/components/contentops/ContentOpsWalkthrough'
import styles from './contentops.module.css'

export const metadata = buildMetadata({
  title: 'ContentOps — n8n approval walkthrough',
  description: 'Explore a clearly labelled content approval demo by Hari K. Inspect human review, retries and rejection, then download the runnable n8n project.',
  path: '/demo/contentops',
})

export default function ContentOpsPage() {
  return (
    <div className={styles.page}>
      <div className={styles.topline}>
        <Link href="/work/contentops-n8n">← Case study</Link>
        <span>CONTENTOPS / BY HARI K</span>
        <a href="/downloads/contentops/contentops-starter.tgz" download>Download runnable project ↗</a>
      </div>
      <header className={styles.intro}>
        <p className={styles.eyebrow}>AI + business automation / interactive walkthrough</p>
        <h1>A draft is only the beginning.</h1>
        <p>See what happens between a content brief and a piece of copy that is ready to publish. Review it, change it, or stop it.</p>
      </header>
      <aside className={styles.disclosure}>
        <strong>Illustrative sandbox.</strong> This page uses sample states in your browser. It does not run n8n or call AI, Notion or Telegram. The downloadable local project runs real n8n and includes its integration test report. No client results are claimed.
      </aside>
      <ContentOpsWalkthrough />
      <section className={styles.proof} aria-labelledby="evidence-heading">
        <div>
          <p className={styles.eyebrow}>Inspect the engineering</p>
          <h2 id="evidence-heading">The evidence is in the handoff.</h2>
          <p>The local project has 31 operational n8n nodes, a Node.js/SQLite service, an authenticated persistent Wait, and a separate error workflow. Vendor integrations are adapters; live account validation is still required.</p>
        </div>
        <ul>
          <li><a href="/downloads/contentops/01-content-approval.json" download>Main n8n workflow JSON <span>31 operational nodes ↗</span></a></li>
          <li><a href="/downloads/contentops/e2e-report.json">Integration test report <span>12 checks · real n8n, fixture APIs ↗</span></a></li>
          <li><a href="/downloads/contentops/README.md">Setup, architecture and limitations <span>Run locally; no keys in the package ↗</span></a></li>
        </ul>
      </section>
      <div className={styles.contact}>
        <div><h2>Have a workflow that needs a human in the loop?</h2><p>Start with one trigger, one review step and a clear definition of done.</p></div>
        <Link href="/contact">Discuss a scoped build ↗</Link>
      </div>
    </div>
  )
}
