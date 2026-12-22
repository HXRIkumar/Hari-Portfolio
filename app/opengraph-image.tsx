import { ImageResponse } from 'next/og'
import { heroLead } from '@/content/hero'
import { siteConfig } from '@/content/site'
import { ogColors as c, ogFonts, ogSize } from '@/lib/seo/og'

export const alt = `${siteConfig.title}. ${heroLead}`
export const size = ogSize
export const contentType = 'image/png'

export default async function OgImage() {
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
        <div style={{ display: 'flex', flexDirection: 'column', fontSize: 168, lineHeight: 0.9, letterSpacing: -6.7 }}>
          <span style={{ fontWeight: 600, marginLeft: -9 }}>Hari K</span>
          <span style={{ fontWeight: 400, marginLeft: -9 }}>{siteConfig.jobTitle}</span>
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            borderTop: `2px solid ${c.line}`,
            paddingTop: 32,
          }}
        >
          <span style={{ fontSize: 36, lineHeight: 1.3, letterSpacing: -0.5, maxWidth: 580 }}>{heroLead}</span>
          <span style={{ fontSize: 30, fontWeight: 600, color: c.accent }}>{new URL(siteConfig.url).host}</span>
        </div>
      </div>
    ),
    { ...ogSize, fonts: await ogFonts() },
  )
}
