import type { Page } from '@playwright/test'

export interface CameraSample {
  at: number
  phase: string | null
  x: number
  y: number
  z: number
}

type CameraProbeWindow = Window & {
  __studioCameraProbe?: { enabled: boolean; samples: CameraSample[] }
}

/** Observe the actual view matrix submitted to WebGL, not animation state.
 * A DOM screenshot or data-phase alone cannot catch an entry-camera pullback. */
export async function installCameraProbe(page: Page) {
  await page.addInitScript(() => {
    const tracked = window as CameraProbeWindow
    const probe = { enabled: false, samples: [] as CameraSample[] }
    tracked.__studioCameraProbe = probe
    for (const constructor of [WebGLRenderingContext, WebGL2RenderingContext]) {
      const prototype = constructor.prototype
      const names = new WeakMap<WebGLUniformLocation, string>()
      const getUniformLocation = prototype.getUniformLocation
      prototype.getUniformLocation = function (program, name) {
        const location = getUniformLocation.call(this, program, name)
        if (location) names.set(location, name)
        return location
      }
      const uniformMatrix4fv = prototype.uniformMatrix4fv
      prototype.uniformMatrix4fv = function (
        this: WebGLRenderingContext | WebGL2RenderingContext,
        location: WebGLUniformLocation | null,
        transpose: GLboolean,
        values: Float32List,
        ...offsets: number[]
      ) {
        const matrix = offsets[0] ? Array.from(values).slice(offsets[0], offsets[0] + 16) : values
        if (probe.enabled && location && names.get(location) === 'viewMatrix') {
          const sample: CameraSample = {
            at: performance.now(),
            phase: document.querySelector<HTMLElement>('.studio')?.dataset.phase ?? null,
            // Inverse translation for the rigid camera view matrix.
            x: -(matrix[0] * matrix[12] + matrix[1] * matrix[13] + matrix[2] * matrix[14]),
            y: -(matrix[4] * matrix[12] + matrix[5] * matrix[13] + matrix[6] * matrix[14]),
            z: -(matrix[8] * matrix[12] + matrix[9] * matrix[13] + matrix[10] * matrix[14]),
          }
          const previous = probe.samples.at(-1)
          if (!previous || previous.phase !== sample.phase
            || Math.hypot(previous.x - sample.x, previous.y - sample.y, previous.z - sample.z) > 0.00001) {
            probe.samples.push(sample)
          }
        }
        return Reflect.apply(uniformMatrix4fv, this, [location, transpose, values, ...offsets])
      }
    }
  })
}

export async function armCameraProbe(page: Page) {
  await page.evaluate(() => {
    const probe = (window as CameraProbeWindow).__studioCameraProbe
    if (!probe) throw new Error('Camera probe must be installed before navigation')
    probe.enabled = true
    probe.samples = []
  })
}

export async function readCameraProbe(page: Page) {
  return page.evaluate(() => (window as CameraProbeWindow).__studioCameraProbe?.samples ?? [])
}

/** The room's measured look-at point, used only as a stable distance reference. */
export function roomRadius(sample: CameraSample) {
  return Math.hypot(sample.x + 0.6, sample.y + 0.8, sample.z - 0.2)
}
