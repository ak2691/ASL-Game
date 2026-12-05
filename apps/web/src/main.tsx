import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/barlow-condensed/500.css'
import '@fontsource/barlow-condensed/700.css'
import '@fontsource/barlow-condensed/800.css'
import '@fontsource/rubik/400.css'
import '@fontsource/rubik/500.css'
import '@fontsource/rubik/700.css'
import '@fontsource/rubik/900.css'
import '@fontsource/press-start-2p/400.css'
import '@fontsource/pixelify-sans/400.css'
import '@fontsource/pixelify-sans/600.css'
import '@fontsource/lilita-one/400.css'
import '@fontsource/kavoon/400.css'
import '@fontsource/nunito/600.css'
import '@fontsource/nunito/700.css'
import '@fontsource/nunito/800.css'
import './index.css'
import './themes/pixel.css'
import './themes/cartoon.css'

// Visual theme: ?theme=pixel, ?theme=cartoon or ?theme=classic (remembered). Cartoon is the default.
const THEMES = ['pixel', 'cartoon', 'classic']
let theme = new URLSearchParams(location.search).get('theme')
try {
  if (theme && THEMES.includes(theme)) localStorage.setItem('theme', theme)
  else theme = localStorage.getItem('theme')
} catch {
  /* ignore */
}
document.documentElement.dataset.theme = theme && THEMES.includes(theme) ? theme : 'cartoon'
// Preload (Nov 30): the sign and hand pictures the Tutorial and Spellbook show, fetched in the background once the
// page is idle, so they're ready (and cached) before those pages open instead of filling in one by one.
const PRELOAD = [...'ACEFHILUW'].map((l) => `/asl/${l}.svg`).concat(['/hands/asl-five.svg', '/hands/asl-one.svg'])
const preload = () => PRELOAD.forEach((src) => (new Image().src = src))
if ('requestIdleCallback' in window) requestIdleCallback(preload, { timeout: 3000 })
else setTimeout(preload, 1500)
import './scrollHint'
import './redesign.css'
import './redesign-play.css'
import './redesign-pages.css'
import './redesign-profile.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
