import { ImageResponse } from 'next/og'
import { profile } from '@/content/profile'
import { siteConfig } from '@/content/site'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { SCENE_VERSION } from '@/components/home/scene/sceneConfig'

export const alt = siteConfig.ogImageAlt
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

/** Share card built from the real hero scene (captured from the runtime), not a mockup. */
export default async function OgImage() {
  const scene = await readFile(join(process.cwd(), `public/posters/ai-scene-share-${SCENE_VERSION}.png`))
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          background: 'radial-gradient(70% 90% at 78% 55%, #16264a 0%, #090d18 70%)',
          color: '#eef2fb',
          fontFamily: 'sans-serif',
        }}
      >
        <img src={`data:image/png;base64,${scene.toString('base64')}`} alt=""
          width={900} height={506} style={{ position: 'absolute', right: -90, top: 92 }} />
        <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', top: 78, left: 72, width: 520 }}>
          <div style={{ display: 'flex', fontSize: 22, color: '#8fb4ff', letterSpacing: 1 }}>{profile.roles[0]}</div>
          <div style={{ display: 'flex', fontSize: 84, fontWeight: 700, letterSpacing: -4, lineHeight: 1, marginTop: 26 }}>Hari K</div>
          <div style={{ display: 'flex', fontSize: 40, lineHeight: 1.15, marginTop: 22, maxWidth: 470, fontWeight: 700, letterSpacing: -1 }}>
            {profile.tagline}
          </div>
        </div>
        <div style={{ display: 'flex', position: 'absolute', left: 72, bottom: 64, fontSize: 20, color: '#9aa8c4' }}>
          Case studies · Xeno · TalbotIQ · Apollo Tyres · Open source
        </div>
      </div>
    ),
    { ...size },
  )
}
