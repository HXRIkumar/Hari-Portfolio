import { ImageResponse } from 'next/og'
import { getProject, projects } from '@/content/projects'
import { siteConfig } from '@/content/site'
import { ogColors as c, ogFonts, ogSize } from '@/lib/seo/og'

export const alt = `Case study by ${siteConfig.title}`
export const size = ogSize
export const contentType = 'image/png'
export const dynamicParams = false

export function generateStaticParams() {
  return projects.map(({ slug }) => ({ slug }))
}


export default async function OgImage({ params }: { params: { slug: string } }) {
  const project = getProject(params.slug)
  if (!project) return new Response('Not found', { status: 404 })
  const { figure, claim, baseline } = project.evidence
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '72px 80px 64px',
          background: c.canvas,
          color: c.ink,
          fontFamily: 'Schibsted Grotesk',
        }}
      >
        <span style={{ fontSize: 56, fontWeight: 600, letterSpacing: -1.8, lineHeight: 1 }}>{project.name}</span>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: 176, fontWeight: 600, letterSpacing: -7, lineHeight: 0.9, marginLeft: -8 }}>{figure}</span>
          <span style={{ fontSize: 40, letterSpacing: -0.6, lineHeight: 1.2, marginTop: 28 }}>{claim}</span>
          <span style={{ fontSize: 30, color: c.inkSoft, lineHeight: 1.3, marginTop: 10 }}>vs {baseline}</span>
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            borderTop: `2px solid ${c.line}`,
            paddingTop: 28,
            fontSize: 28,
          }}
        >
          <span>{siteConfig.title}</span>
          <span style={{ fontWeight: 600, color: c.accent }}>{new URL(siteConfig.url).host}</span>
        </div>
      </div>
    ),
    { ...ogSize, fonts: await ogFonts() },
  )
}
