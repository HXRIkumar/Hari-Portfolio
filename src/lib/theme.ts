export type Theme = 'light' | 'dark'

/** Browser UI colour per theme: the canvas token. */
export const THEME_COLOR: Record<Theme, string> = { light: '#f6f3ec', dark: '#151412' }

/** Sets html[data-theme] and the color-scheme and theme-color metas. Used by the toggle. */
export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', theme)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme])
}

/**
 * Runs in <head> before first paint and does what applyTheme does. Light is the
 * default; a stored 'dark' wins. Inlined as a string, so it needs no request.
 */
export const THEME_SCRIPT = `(function(){var t='light';try{if(localStorage.getItem('theme')==='dark')t='dark'}catch(e){}document.documentElement.dataset.theme=t;var c=document.querySelector('meta[name="color-scheme"]'),m=document.querySelector('meta[name="theme-color"]');if(c)c.setAttribute('content',t);if(m)m.setAttribute('content',t==='dark'?'${THEME_COLOR.dark}':'${THEME_COLOR.light}')})()`
