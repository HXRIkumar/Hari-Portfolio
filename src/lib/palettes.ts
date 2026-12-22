/** The site's colour palettes. Values live in app/globals.css under [data-palette]. */
export const PALETTES = [
  { id: 'midnight', name: 'Midnight', themeColor: '#090f1c' },
  { id: 'daylight', name: 'Daylight', themeColor: '#0b1f7a' },
  { id: 'dusk', name: 'Dusk', themeColor: '#1b0d17' },
] as const

export type PaletteId = (typeof PALETTES)[number]['id']

export const PALETTE_KEY = 'palette'

/**
 * Runs before first paint (inline in <head>), so a returning visitor never sees the wrong
 * palette flash. `?palette=dusk` picks one from a link. The desktop simulator, its demos
 * and dev tools have their own look and stay on the default.
 */
export const PALETTE_SCRIPT = `(function(){try{
if(/^\\/(os|workspace|contact|demo|dev)(\\/|$)/.test(location.pathname))return;
var ids=${JSON.stringify(PALETTES.map((p) => p.id))};
var q=new URLSearchParams(location.search).get('palette');
var id=ids.indexOf(q)>=0?q:localStorage.getItem('${PALETTE_KEY}');
if(ids.indexOf(id)<0)return;
if(id===q)localStorage.setItem('${PALETTE_KEY}',id);
document.documentElement.dataset.palette=id;
}catch(e){}})()`
