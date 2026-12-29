import { useEffect, useRef } from 'react'
import { Logo } from './Upload.jsx'
export const PAGES = [['home', 'Home'], ['menu', 'Products'], ['about', 'About'], ['contact', 'Contact']]
// Liquid glass bar, from the OG Team site: an SVG displacement map bends the page behind it (Chromium, desktop)
function liquid(el) {
  const w = el.offsetWidth, h = el.offsetHeight, r = h / 2, bd = Math.round(h * .28), NS = 'http://www.w3.org/2000/svg'
  const map = `<svg xmlns="${NS}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="r" x1="100%" x2="0%"><stop offset="0%" stop-color="#0000"/><stop offset="100%" stop-color="red"/></linearGradient><linearGradient id="b" x1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#0000"/><stop offset="100%" stop-color="blue"/></linearGradient></defs><rect width="${w}" height="${h}" fill="black"/><rect width="${w}" height="${h}" rx="${r}" fill="url(#r)"/><rect width="${w}" height="${h}" rx="${r}" fill="url(#b)" style="mix-blend-mode:difference"/><rect x="${bd}" y="${bd / 1.6}" width="${w - bd * 2}" height="${h - bd / .8}" rx="${r}" fill="hsl(0 0% 50% / .93)" style="filter:blur(10px)"/></svg>`
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.style.position = 'absolute'
  svg.innerHTML = `<filter id="og-glass" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feImage href="data:image/svg+xml,${encodeURIComponent(map)}" width="${w}" height="${h}" result="map"/><feDisplacementMap in="SourceGraphic" in2="map" scale="-70" xChannelSelector="R" yChannelSelector="B"/></filter>`
  document.body.append(svg); el.classList.add('liquid'); return svg
}
export default function ShopNav({ logo, logoBg, name, at, go, lang, setLang }) {
  const bar = useRef()
  useEffect(() => { if (!/Chrome\//.test(navigator.userAgent) || innerWidth <= 768) return; const svg = liquid(bar.current); return () => svg.remove() }, [])
  return <header className="gnav" ref={bar}>
    <span className="id">{logo && <Logo src={logo} color={logoBg} />}{name}</span>
    {at && <nav className="pages" style={{ margin: 0 }}>{PAGES.map(([k, l]) => <button key={k} className="plain" aria-current={at === k ? 'page' : undefined} onClick={() => go(k)}>{l}</button>)}</nav>}
    <span>{[['en', 'EN'], ['si', 'සිං'], ['ta', 'த']].map(([k, l]) => <button key={k} className="plain" aria-pressed={lang === k} onClick={() => setLang(k)}>{l}</button>)}</span>
  </header>
}
