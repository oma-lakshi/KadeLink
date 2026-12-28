import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
const TAGS = /^(div|section|header|footer|main|nav|article|aside|h[1-6]|p|span|a|ul|ol|li|b|strong|i|em|small|br|hr|details|summary|address|figure|blockquote)$/
// model output is untrusted: rebuild it from an allowlist
function copy(from, to) {
  for (const n of from.childNodes) {
    if (n.nodeType === 3) to.append(n.textContent)
    else if (n.nodeType === 1 && TAGS.test(n.localName)) {
      const el = document.createElement(n.localName)
      for (const k of ['class', 'id', 'data-menu', 'data-page', 'data-contact', 'data-gallery']) if (n.hasAttribute(k)) el.setAttribute(k, n.getAttribute(k))
      if (n.getAttribute('href')?.startsWith('#')) el.setAttribute('href', n.getAttribute('href'))
      copy(n, el); to.append(el)
    }
  }
}
const BASE = '.page{min-height:100%}[data-lang=en] :is(.l-si,.l-ta),[data-lang=si] :is(.l-en,.l-ta),[data-lang=ta] :is(.l-en,.l-si){display:none!important}'
// last line of defence: any text too close to its background is repainted black or white
const rgb = v => [...(v || '').matchAll(/rgba?\(([^)]+)\)/g)].map(m => m[1].split(/[ ,/]+/).map(Number)).filter(c => !(c[3] < .5))
const lum = c => c.slice(0, 3).map(v => (v /= 255) <= .04 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((n, v, i) => n + v * [.2126, .7152, .0722][i], 0)
const ratio = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05)
function readable(box) {
  const dark = document.documentElement.dataset.theme === 'dark'
  for (const el of [box, ...box.querySelectorAll('*')]) {
    if (el.dataset.fixed) { el.style.color = ''; delete el.dataset.fixed }
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && !/^(INPUT|BUTTON)$/.test(el.tagName)) continue
    let bg = []
    for (let p = el; p && !bg.length; p = p.parentElement) { const s = getComputedStyle(p); bg = rgb(s.backgroundColor); if (!bg.length) bg = rgb(s.backgroundImage) }
    const on = (bg.length ? bg : [dark ? [20, 16, 48] : [255, 240, 235]]).map(lum)
    const worst = l => Math.min(...on.map(b => ratio(l, b))), text = rgb(getComputedStyle(el).color)[0]
    if (text && worst(lum(text)) < 4.5) { el.style.color = worst(1) > worst(.008) ? '#fff' : '#111'; el.dataset.fixed = 1 }
  }
}
export default function AgentPage({ page, lang, at, go, slots }) {
  const host = useRef(), [found, setFound] = useState({}), nav = useRef(go); nav.current = go
  useEffect(() => {
    const root = host.current.shadowRoot || host.current.attachShadow({ mode: 'open' })
    const sheet = new CSSStyleSheet(); sheet.replaceSync(page.css + BASE); root.adoptedStyleSheets = [sheet]
    const box = document.createElement('div'); box.className = 'page'
    copy(new DOMParser().parseFromString(page.html, 'text/html').body, box)
    box.onclick = e => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); const id = a.getAttribute('href')?.slice(1)
      if (box.querySelector('[data-page]') && ['home', 'menu', 'about', 'contact'].includes(id)) nav.current(id); else root.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }) }
    root.replaceChildren(box)
    for (const f of page.fonts || []) if (!document.querySelector(`link[data-f="${f}"]`)) document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `https://fonts.googleapis.com/css2?family=${f.replaceAll(' ', '+')}&display=swap` })), document.head.lastChild.dataset.f = f
    const seen = new IntersectionObserver(l => l.forEach(x => x.isIntersecting && x.target.classList.add('on')))
    box.querySelectorAll('.reveal').forEach(x => seen.observe(x)); const spot = (k, where) => box.querySelector(`[data-${k}]`) || box.querySelector(`[data-page=${where}]`)?.appendChild(document.createElement('div')) || box.appendChild(document.createElement('div'))
    setFound({ menu: box.querySelector('[data-menu]'), contact: spot('contact', 'contact'), gallery: spot('gallery', 'home') })
  }, [page])
  useEffect(() => {
    const box = host.current.shadowRoot?.querySelector('.page'); if (!box) return
    box.setAttribute('data-lang', lang)
    box.querySelectorAll('[data-page]').forEach(x => x.style.display = at && x.dataset.page !== at ? 'none' : '')
    let t; const paint = () => {
      const dark = document.documentElement.dataset.theme === 'dark', own = /\.dark[^-\w]/.test(page.css)
      box.classList.toggle('dark', dark); host.current.style.filter = dark && !own ? 'invert(.92) hue-rotate(180deg)' : ''
      clearTimeout(t); t = setTimeout(() => readable(box), 700)
    }
    paint(); addEventListener('kade-theme', paint); return () => { clearTimeout(t); removeEventListener('kade-theme', paint) }
  }, [page, lang, at, found, slots])
  return <><div className="agent" ref={host} />{Object.entries(found).map(([k, el]) => el && createPortal(slots[k] || null, el, k))}</>
}
