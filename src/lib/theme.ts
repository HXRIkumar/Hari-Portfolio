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
 * Runs in <head> before first paint: sets html[data-theme] and writes the color-scheme
 * and theme-color metas. Light is the default; a stored 'dark' wins. The metas are made
 * here, not rendered by React, because React matches head metas by content on hydration
 * and would add a second, light pair next to a dark one. Inlined as a string, so it
 * needs no request.
 */
export const THEME_SCRIPT = `(function(){var t='light';try{if(localStorage.getItem('theme')==='dark')t='dark'}catch(e){}document.documentElement.dataset.theme=t;[['color-scheme',t],['theme-color',t==='dark'?'${THEME_COLOR.dark}':'${THEME_COLOR.light}']].forEach(function(p){var m=document.createElement('meta');m.name=p[0];m.content=p[1];document.head.appendChild(m)})})()`
