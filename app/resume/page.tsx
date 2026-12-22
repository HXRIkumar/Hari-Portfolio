import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Résumé' }

export default function ResumePage() {
  return (
    <>
      <h1>Résumé</h1>
      <p>
        Placeholder for the résumé. <a href="/Hari-K-Resume.pdf">Download PDF</a>
      </p>
    </>
  )
}
