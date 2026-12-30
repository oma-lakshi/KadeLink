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
// the menu sits in the shadow root, where shop.css cannot reach: keep product photos inside their boxes
const PIC = ':where(.page .cards .pic){aspect-ratio:4/3}.page .cards .pic{width:100%;box-sizing:border-box;position:relative;overflow:hidden;display:grid;place-items:center}.page .cards .pic img{position:absolute;inset:0;width:100%!important;height:100%!important;object-fit:cover;margin:0!important}'
const BASE = '.flip img{filter:invert(1) hue-rotate(180deg)}.page{min-height:100%}[data-lang=en] :is(.l-si,.l-ta),[data-lang=si] :is(.l-en,.l-ta),[data-lang=ta] :is(.l-en,.l-si){display:none!important}.find{display:flex;flex-wrap:wrap;gap:.5rem;margin:0 0 1.5rem}.find input{flex:1 1 100%;min-width:0;box-sizing:border-box;font:inherit;padding:.8rem 1.2rem;border-radius:2rem;border:2px solid currentColor;background:transparent;color:inherit}.find button{font:inherit;padding:.4rem 1rem;border-radius:2rem;border:2px solid currentColor;background:transparent;color:inherit;cursor:pointer;opacity:.65}.find button[aria-pressed=true]{opacity:1;font-weight:800;border-width:3px}.page .gallery.fan{display:flex;justify-content:center;align-items:center;max-width:60rem;margin:0 auto;padding:2.5rem 1rem 3.5rem}.page .gallery.fan img{width:min(28%,14rem);height:auto;aspect-ratio:3/4;object-fit:cover;margin:0 -1%;border-radius:1rem;box-shadow:0 14px 32px rgba(0,0,0,.22);transform:rotate(calc(var(--i)*5deg)) translateY(calc(var(--i)*var(--i)*7px))}.page .gallery.fan img{position:relative;transition:transform .35s}.page .gallery.fan img[style="--i: 0;"]{z-index:1;transform:scale(1.1)}.page .gallery.fan img:not(:only-child):is(:hover,:active){z-index:2;transform:scale(1.18)!important}.page .gallery.fan img:only-child{width:min(100%,32rem);aspect-ratio:4/3;transform:none}'
// last line of defence: any text too close to its background is repainted black or white
const rgb = v => [...(v || '').matchAll(/rgba?\(([^)]+)\)/g)].map(m => m[1].split(/[ ,/]+/).map(Number)).filter(c => !(c[3] < .5))
const lum = c => c.slice(0, 3).map(v => (v /= 255) <= .04 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((n, v, i) => n + v * [.2126, .7152, .0722][i], 0)
const ratio = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05)
// is the page painted light or dark? if it disagrees with the chosen mode, it gets flipped
function mostlyDark(box) {
  let n = 0
  for (const el of [box, ...box.querySelectorAll('*')]) {
    const r = el.getBoundingClientRect(), s = getComputedStyle(el); let c = rgb(s.backgroundColor); if (!c.length) c = rgb(s.backgroundImage)
    if (c.length) n += r.width * r.height * (c.reduce((t, x) => t + lum(x), 0) / c.length < .2 ? 1 : -1)
  }
  return n === 0 ? null : n > 0
}
function readable(box, dark) {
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
export default function AgentPage({ page, lang, at, go, slots, hideHero }) {
  const host = useRef(), [found, setFound] = useState({}), nav = useRef(go); nav.current = go
  useEffect(() => {
    const root = host.current.shadowRoot || host.current.attachShadow({ mode: 'open' })
    const sheet = new CSSStyleSheet(); sheet.replaceSync(page.css + BASE + PIC); root.adoptedStyleSheets = [sheet]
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
    const h1 = box.querySelector('[data-page=home] h1')
    let old = h1; while (old && !/^(SECTION|HEADER)$/.test(old.tagName) && !old.parentElement.dataset.page) old = old.parentElement
    if (old && !old.dataset.page && old.parentElement.children.length > 1) old.style.display = hideHero ? 'none' : ''
    // hide sections the model left with a heading and nothing under it
    for (const el of box.querySelectorAll('section')) {
      if (el.matches('[data-page]') || el.querySelector(`[data-menu],[data-contact],a,details,h1${slots.gallery ? ',[data-gallery]' : ''}`) || el.matches('[data-menu],[data-contact],[data-gallery]')) continue
      const rest = el.cloneNode(true); rest.querySelectorAll('h2,h3,h4,h5,h6,small').forEach(x => x.remove())
      if (el.querySelector('h2,h3') && !rest.textContent.trim()) el.style.display = 'none'
    }
    // centre card grids that would leave empty columns
    for (const el of box.querySelectorAll('*')) {
      const s = getComputedStyle(el)
      if (s.display !== 'grid' || !el.offsetWidth || el.matches('.cards')) continue
      const cols = s.gridTemplateColumns.split(' ').map(parseFloat), kids = [...el.children].filter(c => getComputedStyle(c).display !== 'none')
      if (cols.length < 2 || Math.max(...cols) - Math.min(...cols) > 2 || !(kids.length % cols.length) || kids.some(c => getComputedStyle(c).gridColumnStart !== 'auto')) continue
      Object.assign(el.style, { display: 'flex', flexWrap: 'wrap', justifyContent: 'center' }); kids.forEach(c => { c.style.flex = `0 1 ${cols[0]}px` })
    }
    let t; const paint = () => {
      const dark = document.documentElement.dataset.theme === 'dark'
      box.classList.toggle('dark', dark)
      const fit = () => {
        const painted = mostlyDark(box), flip = painted !== null && painted !== dark
        box.classList.toggle('flip', flip); host.current.style.filter = flip ? 'invert(1) hue-rotate(180deg)' : ''
        return flip ? !dark : dark
      }
      fit(); clearTimeout(t); t = setTimeout(() => readable(box, fit()), 700)
    }
    paint(); addEventListener('kade-theme', paint); return () => { clearTimeout(t); removeEventListener('kade-theme', paint) }
  }, [page, lang, at, found, slots, hideHero])
  return <><div className="agent" ref={host} />{Object.entries(found).map(([k, el]) => el && createPortal(slots[k] || null, el, k))}</>
}
