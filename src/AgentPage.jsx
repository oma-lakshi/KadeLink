import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
const TAGS = /^(div|section|header|footer|main|nav|article|aside|h[1-6]|p|span|a|ul|ol|li|b|strong|i|em|small|br|hr|details|summary|address|figure|blockquote)$/
// model output is untrusted: rebuild it from an allowlist
function copy(from, to) {
  for (const n of from.childNodes) {
    if (n.nodeType === 3) to.append(n.textContent)
    else if (n.nodeType === 1 && TAGS.test(n.localName)) {
      const el = document.createElement(n.localName)
      for (const k of ['class', 'id', 'data-menu']) if (n.hasAttribute(k)) el.setAttribute(k, n.getAttribute(k))
      if (n.getAttribute('href')?.startsWith('#')) el.setAttribute('href', n.getAttribute('href'))
      copy(n, el); to.append(el)
    }
  }
}
const BASE = '.page{min-height:100%}[data-lang=en] :is(.l-si,.l-ta),[data-lang=si] :is(.l-en,.l-ta),[data-lang=ta] :is(.l-en,.l-si){display:none!important}'
export default function AgentPage({ page, lang, children }) {
  const host = useRef(), [slot, setSlot] = useState()
  useEffect(() => {
    const root = host.current.shadowRoot || host.current.attachShadow({ mode: 'open' })
    const sheet = new CSSStyleSheet(); sheet.replaceSync(page.css + BASE); root.adoptedStyleSheets = [sheet]
    const box = document.createElement('div'); box.className = 'page'
    copy(new DOMParser().parseFromString(page.html, 'text/html').body, box)
    box.onclick = e => { const a = e.target.closest('a'); if (a) { e.preventDefault(); root.getElementById(a.getAttribute('href').slice(1))?.scrollIntoView({ behavior: 'smooth' }) } }
    root.replaceChildren(box)
    for (const f of page.fonts || []) if (!document.querySelector(`link[data-f="${f}"]`)) document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `https://fonts.googleapis.com/css2?family=${f.replaceAll(' ', '+')}&display=swap` })), document.head.lastChild.dataset.f = f
    const seen = new IntersectionObserver(l => l.forEach(x => x.isIntersecting && x.target.classList.add('on')))
    box.querySelectorAll('.reveal').forEach(x => seen.observe(x)); setSlot(box.querySelector('[data-menu]'))
  }, [page])
  useEffect(() => { host.current.shadowRoot?.firstChild?.setAttribute('data-lang', lang) }, [lang, slot])
  return <><div className="agent" ref={host} />{slot && createPortal(children, slot)}</>
}
