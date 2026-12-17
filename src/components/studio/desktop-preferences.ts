export const WALLPAPERS = [
  { id: 'graphite', label: 'Graphite', description: 'Sculpted light on charcoal' },
  { id: 'aurora', label: 'Aurora', description: 'Soft ribbons in daylight' },
  { id: 'midnight', label: 'Midnight', description: 'A quiet blue after dark' },
] as const

export type WallpaperId = (typeof WALLPAPERS)[number]['id']
export interface DesktopPreferences {
  wallpaper: WallpaperId
  appearance: 'light' | 'dark'
  dockSize: number
  reducedTransparency: boolean
  brightness: number
}

export const DEFAULT_PREFERENCES: DesktopPreferences = {
  wallpaper: 'graphite',
  appearance: 'light',
  dockSize: 40,
  reducedTransparency: false,
  brightness: 100,
}
export const PREFERENCES_KEY = 'hari-studio-preferences:v1'

/** Read only the small, versioned preference schema; never trust stored JSON. */
export function readDesktopPreferences(): {
  preferences: DesktopPreferences
  storageAvailable: boolean
} {
  try {
    const serialized = localStorage.getItem(PREFERENCES_KEY)
    if (!serialized) {
      const brightness = Number(localStorage.getItem('hari-studio-brightness'))
      return {
        preferences: {
          ...DEFAULT_PREFERENCES,
          appearance:
            localStorage.getItem('hari-studio-appearance') === 'dark' ? 'dark' : 'light',
          brightness: brightness >= 65 && brightness <= 100 ? brightness : 100,
        },
        storageAvailable: true,
      }
    }
    const value: unknown = JSON.parse(serialized)
    const stored =
      value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
    return {
      preferences: {
        wallpaper: WALLPAPERS.some((wallpaper) => wallpaper.id === stored.wallpaper)
          ? (stored.wallpaper as WallpaperId)
          : DEFAULT_PREFERENCES.wallpaper,
        appearance: stored.appearance === 'dark' ? 'dark' : 'light',
        dockSize:
          typeof stored.dockSize === 'number' && Number.isFinite(stored.dockSize)
            ? Math.max(36, Math.min(56, Math.round(stored.dockSize / 4) * 4))
            : DEFAULT_PREFERENCES.dockSize,
        reducedTransparency: stored.reducedTransparency === true,
        brightness:
          typeof stored.brightness === 'number' && Number.isFinite(stored.brightness)
            ? Math.max(65, Math.min(100, stored.brightness))
            : DEFAULT_PREFERENCES.brightness,
      },
      storageAvailable: true,
    }
  } catch {
    return { preferences: { ...DEFAULT_PREFERENCES }, storageAvailable: false }
  }
}

export function saveDesktopPreferences(preferences: DesktopPreferences): boolean {
  try {
    localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences))
    return true
  } catch {
    return false
  }
}
