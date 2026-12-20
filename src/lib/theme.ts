// Shared by the layout (server) and the footer's mode switch (client).
export const THEME_KEY = 'omorros-theme'

// Runs in <head> before the first paint, so a page never flashes the wrong
// colours. A stored choice wins, otherwise the system setting decides.
export const themeScript = `try{var s=null;try{s=localStorage.getItem('${THEME_KEY}')}catch(e){}var d=s==='dark'||(s!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d)}catch(e){}`
