import { ImageResponse } from 'next/og'
import { siteConfig } from '@/content/site'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { SCENE_VERSION } from '@/components/home/scene/sceneConfig'

export const alt = siteConfig.ogImageAlt
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

/** Share card: the headline in the site's own typeface over the real hero scene. */
export default async function OgImage() {
  const [scene, display] = await Promise.all([
    readFile(join(process.cwd(), `public/posters/ai-scene-share-${SCENE_VERSION}.png`)),
    readFile(join(process.cwd(), 'src/fonts/bricolage-grotesque-narrow-700.ttf')),
  ])
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: '#0b1c86', color: '#f8f9ff', fontFamily: 'Display' }}>
        <img src={`data:image/png;base64,${scene.toString('base64')}`} alt=""
          width={860} height={484} style={{ position: 'absolute', right: -170, top: 168 }} />
        <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', top: 64, left: 72 }}>
          <div style={{ display: 'flex', fontSize: 38, color: '#f5da58', letterSpacing: -0.5 }}>Hari K, AI Engineer</div>
          <div style={{ display: 'flex', flexDirection: 'column', fontSize: 94, letterSpacing: -3.5, lineHeight: 0.98, marginTop: 20 }}>
            <span>I build LLM</span><span>products that</span><span>hold up in</span><span>production.</span>
          </div>
        </div>
        <div style={{ display: 'flex', position: 'absolute', left: 72, bottom: 52, fontSize: 32, color: '#dfe5ff' }}>hxri.dev</div>
      </div>
    ),
    { ...size, fonts: [{ name: 'Display', data: display, weight: 700, style: 'normal' }] },
  )
}
