import { ImageResponse } from 'next/og'
import { profile } from '@/content/profile'
import { siteConfig } from '@/content/site'

export const alt = siteConfig.ogImageAlt
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

/** Branded Open Graph image — "workstation in a dark room" look. */
export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '80px',
          background:
            'radial-gradient(60% 60% at 50% 30%, #18181b 0%, #0b0b0c 70%)',
          color: '#ededed',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            fontSize: 24,
            letterSpacing: 6,
            textTransform: 'uppercase',
            color: '#8a8a8f',
          }}
        >
          Portfolio OS
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontSize: 150, fontWeight: 800, lineHeight: 1 }}>
            HARI K
          </div>
          <div style={{ display: 'flex', fontSize: 38, marginTop: 24, color: '#c8c8cc' }}>
            {profile.roles.slice(0, 3).join('  ·  ')}
          </div>
        </div>

        <div style={{ display: 'flex', fontSize: 30, color: '#a1a1a6', maxWidth: 900 }}>
          {profile.tagline}
        </div>
      </div>
    ),
    { ...size },
  )
}
