import { projects } from '@/content/projects'

export const apps = [
  {
    id: 'start',
    label: 'Start here',
    short: 'Start here',
    description: 'A short introduction, selected work, and evidence to explore',
  },
  {
    id: 'about',
    label: 'About Hari',
    short: 'About',
    description: 'A little about the person behind the work',
  },
  {
    id: 'projects',
    label: 'Projects',
    short: 'Projects',
    description: 'Products, experiments, and working demos',
  },
  {
    id: 'experience',
    label: 'Experience',
    short: 'Experience',
    description: 'How I work, from requirements to handover',
  },
  {
    id: 'resume',
    label: 'Résumé',
    short: 'Résumé',
    description: 'Skills, experience, and selected work',
  },
  {
    id: 'contact',
    label: 'Contact',
    short: 'Contact',
    description: 'Start a conversation about your project',
  },
  {
    id: 'terminal',
    label: 'Terminal',
    short: 'Terminal',
    description: 'Explore the workspace with a few commands',
  },
  {
    id: 'settings',
    label: 'Settings',
    short: 'Settings',
    description: 'Wallpaper, appearance, and a desktop that feels like yours',
  },
  {
    id: 'notes',
    label: 'Field notes',
    short: 'Field notes',
    description:
      'The engineering decisions behind the work: reliability, evidence, and AI',
  },
  {
    id: 'credits',
    label: 'This Mac',
    short: 'This Mac',
    description: 'A little about Hari’s personal workspace',
  },
] as const

export type AppId = (typeof apps)[number]['id']
export const dockApps: readonly AppId[] = [
  'start',
  'projects',
  'contact',
  'terminal',
  'notes',
  'settings',
]
export type WindowId = AppId | `project:${string}`
export interface FinderPreferences {
  view: 'gallery' | 'list'
  sort: 'selected' | 'name' | 'year'
}
export const DEFAULT_FINDER_PREFERENCES: FinderPreferences = {
  view: 'gallery',
  sort: 'selected',
}
export interface DesktopWindowState {
  id: WindowId
  minimized: boolean
}
export type DesktopAction =
  | { type: 'open' | 'focus' | 'close' | 'minimize'; id: WindowId }
  | { type: 'show-desktop' }
  | { type: 'restore-all' }

export function windowTitle(id: WindowId): string {
  if (id.startsWith('project:'))
    return projects.find((p) => `project:${p.slug}` === id)?.title ?? 'Project'
  return apps.find((a) => a.id === id)?.label ?? 'Workspace'
}

/** Window stacking follows the reference OS: interaction promotes a window,
 * minimize preserves it, and the dock restores the existing instance. */
export function desktopReducer(
  windows: DesktopWindowState[],
  action: DesktopAction,
): DesktopWindowState[] {
  if (action.type === 'show-desktop')
    return windows.map((w) => ({ ...w, minimized: true }))
  if (action.type === 'restore-all')
    return windows.map((w) => ({ ...w, minimized: false }))
  if (action.type === 'close') return windows.filter((w) => w.id !== action.id)
  if (action.type === 'minimize')
    return windows.map((w) => (w.id === action.id ? { ...w, minimized: true } : w))
  const existing = windows.find((w) => w.id === action.id)
  if (action.type === 'focus' && (!existing || windows.at(-1)?.id === action.id))
    return windows
  return [
    ...windows.filter((w) => w.id !== action.id),
    { id: action.id, minimized: false },
  ]
}
