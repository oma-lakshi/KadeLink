import { useState } from 'react'
import { createPortal } from 'react-dom'
import { search } from './search.js'
import { say } from './notices.js'
import Turnstile, { CHECK } from './Turnstile.jsx'
const SIZE = /(?:[\s\-–]+[([]?|[([]|^)(extra large|large|medium|small|regular|full|half|big|xl|l|m|s|ලොකු|මධ්‍යම|කුඩා|පොඩි|பெரிய|நடுத்தர|சிறிய)(?![\p{L}\p{M}])[)\]]?/iu
const strip = v => (v || '').replace(SIZE, '').trim()

export function group(items, lang, cats) {
  const map = new Map()
  for (const x of items) { const k = strip(x.en).toLowerCase() || x.en; map.set(k, [...(map.get(k) || []), x]) }
  const list = [...map].map(([key, v]) => {
    v.sort((a, z) => a.price - z.price)
    const many = v.length > 1, f = v[0], name = many ? strip(f[lang] || f.en) : f[lang] || f.en
    return { key, name, v, image: v.find(x => x.image)?.image, text: v.map(x => `${x.en} ${x.si} ${x.ta}`).join(' ').toLowerCase(), cat: cats?.[f.en], last: strip(f.en).split(' ').pop() }
  })
  // no AI category (older shop, or product added later): group by a shared last word, e.g. "Kottu"
  for (const g of list) g.cat ||= list.filter(o => o.last.toLowerCase() === g.last.toLowerCase()).length > 1 ? g.last : ''
  return list
}

export default function Menu({ db, shop, items, lang, cats, preview }) {
  const [find, setFind] = useState(''), [cat, setCat] = useState(''), [pick, setPick] = useState(), [cart, setCart] = useState([]), [open, setOpen] = useState(false)
  const [who, setWho] = useState({ name: '', note: '' }), [err, setErr] = useState('')
  const [token, setToken] = useState(''), [round, setRound] = useState(0), [sending, setSending] = useState(false)
  const all = group(items, lang, cats), chips = [...new Set(all.map(g => g.cat).filter(Boolean))]
  const shown = search(all.filter(g => !cat || g.cat === cat), find)
  const size = x => x.en.match(SIZE)?.[1] || 'Regular'
  const count = cart.reduce((s, l) => s + l.qty, 0), total = cart.reduce((s, l) => s + l.qty * l.price, 0)
  const addLine = () => {
    const x = pick.v.find(i => i.id === pick.id)
    if (cart.length >= 40) return setPick()
    setCart([...cart, { id: x.id, en: x.en, price: x.price, qty: pick.qty, note: pick.note.trim() }]); setPick()
  }
  async function order() {
    if (preview) return setErr('Ordering is off in the preview.')
    if (!who.name.trim()) return setErr('Add your name.')
    const note = [...cart.filter(l => l.note).map(l => `${l.en}: ${l.note}`), who.note].filter(Boolean).join('; ')
    if (sending) return
    if (CHECK && !token) return setErr('Wait for the security check to finish.')
    setErr(''); setSending(true)
    let r, d = {}
    try {
      r = await fetch('/api/order', { method: 'POST', body: JSON.stringify({ token, shop: shop.id, name: who.name, note: note.slice(0, 300), lines: cart.map(l => ({ id: l.id, qty: l.qty })) }) })
      d = await r.json().catch(() => ({}))
    } catch {}
    setSending(false); setToken(''); setRound(n => n + 1)
    if (d.error === 'busy') return say('This shop is getting lots of orders', 'Please try again in 10 minutes.')
    if (d.error === 'check') return say('Security check failed', 'Please tap the order button again.')
    if (!r?.ok || !d.id) return say('Your order was not sent', 'Try again in a minute, or message the shop on WhatsApp.')
    const id = d.id
    const text = `Order #${id.slice(0, 4).toUpperCase()} for ${shop.name}\nName: ${who.name}\n${cart.map(l => `${l.qty} x ${l.en}${l.note ? ` (${l.note})` : ''}`).join('\n')}\nTotal Rs. ${total}${who.note ? '\nNote: ' + who.note : ''}`
    location.href = `https://wa.me/${shop.whatsapp}?text=${encodeURIComponent(text)}`
  }
  return <>
    {items.length > 0 && <div className="find"><input type="search" aria-label="Search products" placeholder="Search products" value={find} onChange={e => setFind(e.target.value)} />
      {chips.length > 1 && ['', ...chips].map(c => <button key={c} aria-pressed={cat === c} onClick={() => setCat(c)}>{c || 'All'}</button>)}</div>}
    {!shown.length && <p>{items.length ? 'Nothing matches. Try another word.' : 'Products are coming soon.'}</p>}
    <div className="cards">{shown.map(g => <article key={g.key}>
      <div className="pic">{g.image ? <img src={g.image} alt="" loading="lazy" /> : <span>{g.name[0]}</span>}</div>
      <h3>{g.name}</h3><div className="buy"><b>{g.v.length > 1 ? 'From ' : ''}Rs. {g.v[0].price}</b>
        <button className="plain add" onClick={() => setPick({ ...g, id: g.v[0].id, qty: 1, note: '' })}>Add</button></div></article>)}</div>
    {createPortal(<div className="kl">
      {count > 0 && !open && !pick && <button className="kl-cap" onClick={() => setOpen(true)} aria-label={`Open cart, ${count} items`}>
        <span className="kl-icon"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 3h3l3 12h10l3-9H6M9 20h.01M17 20h.01" /></svg><i>{count}</i></span>
        <b>Rs. {total}</b></button>}
      {(pick || open) && <div className={'kl-back' + (pick ? '' : ' side')} onClick={e => e.target === e.currentTarget && (setPick(), setOpen(false))}><div className="kl-sheet" role="dialog" aria-modal="true">
        <header><h3>{pick ? pick.name : 'Your cart'}</h3><button aria-label="Close" onClick={() => { setPick(); setOpen(false) }}>✕</button></header>
        {pick ? <>
          {pick.v.length > 1 && pick.v.map(x => <label key={x.id}><input type="radio" name="size" checked={pick.id === x.id} onChange={() => setPick({ ...pick, id: x.id })} /><span>{size(x)}</span><b>Rs. {x.price}</b></label>)}
          <input placeholder="Extra notes (e.g. less spicy)" maxLength="60" value={pick.note} onChange={e => setPick({ ...pick, note: e.target.value })} />
          <p className="kl-qty">Quantity <span><button aria-label="less" onClick={() => setPick({ ...pick, qty: Math.max(1, pick.qty - 1) })}>−</button>{pick.qty}<button aria-label="more" onClick={() => setPick({ ...pick, qty: Math.min(50, pick.qty + 1) })}>+</button></span></p>
          <button className="kl-go" onClick={addLine}>Add to cart</button></>
        : !count ? <p>Your cart is empty.</p> : <>
          <ul>{cart.map((l, i) => <li key={i}><span>{l.qty} x {l.en}{l.note && <small>{l.note}</small>}</span><b>Rs. {l.qty * l.price}</b><button aria-label={`Remove ${l.en}`} onClick={() => setCart(cart.filter((_, n) => n !== i))}>✕</button></li>)}</ul>
          <p className="kl-qty">Total <b>Rs. {total}</b></p>
          <input placeholder="Your name" maxLength="60" value={who.name} onChange={e => setWho({ ...who, name: e.target.value })} />
          <input placeholder="Note for the shop (optional)" maxLength="120" value={who.note} onChange={e => setWho({ ...who, note: e.target.value })} />
          <p role="alert">{err}</p>{!preview && <Turnstile key={round} onToken={setToken} />}<button className="kl-go" disabled={sending} onClick={order}>{sending ? 'Sending…' : 'Place order on WhatsApp'}</button></>}
      </div></div>}
    </div>, document.body)}
  </>
}
