import { ImageResponse } from 'next/og'
import { profile } from '@/content/profile'
import { siteConfig } from '@/content/site'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

export const alt = siteConfig.ogImageAlt
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

/** A share card of the actual authored room, not an unrelated marketing mockup. */
export default async function OgImage() {
  const room = await readFile(join(process.cwd(), 'public/posters/studio-share-v6.png'))
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          background: '#f0f2f5',
          color: '#263545',
          fontFamily: 'sans-serif',
        }}
      >
        <img src={`data:image/png;base64,${room.toString('base64')}`} alt=""
          width={1500} height={938} style={{ position: 'absolute', left: 40, top: -140 }} />
        <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', top: 90, left: 70, width: 430 }}>
          <div style={{ display: 'flex', fontSize: 19, color: '#627183' }}>Inside my workspace</div>
          <div style={{ display: 'flex', fontSize: 86, fontWeight: 700, letterSpacing: -5, marginTop: 30 }}>Hari K</div>
          <div style={{ display: 'flex', fontSize: 29, lineHeight: 1.35, marginTop: 10, maxWidth: 380 }}>{profile.roles[0]}</div>
          <div style={{ display: 'flex', fontSize: 21, lineHeight: 1.55, color: '#5b6a7b', marginTop: 24, maxWidth: 335 }}>{profile.tagline}</div>
        </div>
        <div style={{ display: 'flex', position: 'absolute', left: 70, bottom: 58, fontSize: 18, color: '#52667b' }}>
          Selected work · Field notes · A little curiosity
        </div>
      </div>
    ),
    { ...size },
  )
}
