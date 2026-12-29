import { useEffect, useState } from 'react'
import './home.css'
import { Logo } from './Upload.jsx'
const IDEAS = ['Bakery in Jaffna. Open 6am to 8pm, orders on WhatsApp.', 'Tailor shop in Kandy. Customers book fittings.', 'School canteen. Students order before the interval.']
const EXAMPLES = [['Bakery', IDEAS[0]], ['Tailor', IDEAS[1]], ['Canteen', IDEAS[2]]]
const SHOTS = [['hardware', 'Hardware stores'], ['camera', 'Camera and photo shops'], ['fashion', 'Fashion and accessories'], ['desk', 'Home businesses'], ['office', 'Services in town']]
const HOW = [['Tell us', 'Type a few lines or add a photo of your menu.'], ['Agents build', 'One reads your details, another designs your page.'], ['Take orders', 'Share the QR code. Orders reach WhatsApp.']]
const FAQ = [['Do I need to know coding?', 'No. Describe your shop and answer a few questions.'], ['How do customers pay?', 'They pay the shop directly. KadeLink takes no payments.'], ['Can I change prices later?', 'Yes, from your dashboard.']]

function Prompt({ idea, onIdea, photo, setPhoto, attach, read, session, google, busy }) {
  const [hint, setHint] = useState(''), [show, setShow] = useState(false)
  useEffect(() => {
    let n = 0, c = 0
    const t = setInterval(() => { const s = IDEAS[n % IDEAS.length]; setHint(s.slice(0, ++c)); if (c > s.length + 30) { c = 0; n++ } }, 55)
    return () => clearInterval(t)
  }, [])
  const full = IDEAS.find(s => s.startsWith(hint)) || IDEAS[0]
  return <div className="pbox"><div className="pin">
    {photo && <p><img src={`data:image/jpeg;base64,${photo}`} alt="Attached" width="90" /> <button className="plain" onClick={() => setPhoto('')}>Remove</button></p>}
    <textarea rows="1" aria-label="Describe your shop" placeholder={hint} value={idea} onChange={e => onIdea(e.target.value)}
      ref={el => { if (el) { el.style.height = '0'; el.style.height = Math.min(el.scrollHeight, 220) + 'px' } }}
      onPaste={e => { const f = [...e.clipboardData.files].find(x => x.type.startsWith('image/')); if (f && session) { e.preventDefault(); attach(f) } }}
      onKeyDown={e => {
        if (e.key === 'Tab' && !e.shiftKey && !idea) { e.preventDefault(); onIdea(full) }
        if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); session ? read() : google() }
      }} />
    <div className="prow">
      {session ? <label className="chip">＋ Add a photo to extract information<input type="file" accept="image/*" hidden onChange={e => { const f = e.target.files[0]; e.target.value = ''; if (f) attach(f) }} /></label>
        : <button className="plain chip" onClick={google}>＋ Add a photo to extract information</button>}
      <button className="plain chip" aria-expanded={show} onClick={() => setShow(!show)}>Examples</button>
      <button className="plain go" disabled={!!session && (busy || !(idea.trim() || photo))} onClick={session ? read : google}>{session ? 'Build my shop' : 'Sign in to build'} ↗</button>
    </div>
    {show && <div className="prow">{EXAMPLES.map(([h, p]) => <button key={h} className="plain chip" onClick={() => { onIdea(p); setShow(false) }}>{h}</button>)}</div>}
  </div></div>
}

export default function Home({ msg, ...p }) {
  useEffect(() => {
    const seen = new IntersectionObserver(list => list.forEach(e => e.isIntersecting && e.target.classList.add('in')), { threshold: .12 })
    document.querySelectorAll('.home .rise').forEach(el => seen.observe(el))
    return () => seen.disconnect()
  }, [])
  const to = id => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  return <main className="home">
    <nav className="top-pill"><b><Logo src="/logo.png" />KadeLink</b><span>{[['shops', 'Shops'], ['how', 'How it works'], ['faq', 'Questions']].map(([id, l]) => <button key={id} className="plain" onClick={() => to(id)}>{l}</button>)}</span>
      <button className="plain go" onClick={p.session ? () => to('start') : p.google}>{p.session ? 'Start building' : 'Sign in'}</button></nav>
    <section className="first" id="start"><h1>Your shop, online<em>by tonight.</em></h1><Prompt {...p} /><p role="status">{msg}</p></section>
    <section className="rise" id="shops"><h2>Made for every kind of shop.</h2><div className="fan">{SHOTS.map(([f, l]) => <figure key={f}><img src={`/home/${f}.jpg`} alt={l} loading="lazy" /><figcaption>{l}</figcaption></figure>)}</div></section>
    <section className="rise" id="how"><h2>Three steps.</h2><div className="steps">{HOW.map(([h, t], i) => <article key={h}><small>0{i + 1}</small><h3>{h}</h3><p>{t}</p></article>)}</div></section>
    <section className="rise" id="faq"><h2>Questions.</h2>{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>
    <section className="rise last"><h2>KadeLink. For your shop.</h2><Prompt {...p} /></section>
    <footer>KadeLink · Made for Sri Lankan shops, school canteens and student stalls. · <a href="/legal.html">Privacy and terms</a></footer>
  </main>
}
