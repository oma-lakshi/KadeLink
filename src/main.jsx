import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import QRCode from 'qrcode'
import './style.css'
import { Side, Landing, STYLES, THEMES } from './Shell.jsx'
import Dashboard from './Dashboard.jsx'

const db = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_KEY)
const google = () => db.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.href } })
const num = v => v.replace(/\D/g, '').replace(/^0/, '94')
const useSession = () => {
  const [s, setS] = useState(undefined)
  useEffect(() => {
    db.auth.getSession().then(({ data }) => setS(data.session))
    const { data } = db.auth.onAuthStateChange((_, x) => setS(x))
    return () => data.subscription.unsubscribe()
  }, [])
  return s
}
async function shrink(file) {
  const img = await createImageBitmap(file), k = Math.min(1, 1600 / Math.max(img.width, img.height))
  const c = Object.assign(document.createElement('canvas'), { width: img.width * k, height: img.height * k })
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
  return c.toDataURL('image/jpeg', 0.85).split(',')[1]
}
const Field = ({ label, ...p }) => <label className="f">{label}<input {...p} /></label>

function Create({ session }) {
  const [items, setItems] = useState([]), [ai, setAi] = useState(null), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false)
  const [shop, setShop] = useState({ name: '', whatsapp: '', instagram: '', objective: '', hours: '', address: '' })
  const [answers, setAnswers] = useState({}), [live, setLive] = useState(null)
  const set = (k, v) => setShop({ ...shop, [k]: v })

  const [log, setLog] = useState([]), [view, setView] = useState('edit')
  useEffect(() => { const back = () => setView(location.pathname === '/build' ? 'build' : 'edit'); addEventListener('popstate', back); return () => removeEventListener('popstate', back) }, [])
  const go = v => { history.pushState({}, '', v === 'build' ? '/build' : '/'); setView(v); scrollTo(0, 0) }
  const [idea, setIdea] = useState(() => sessionStorage.getItem('idea') || ''), [photo, setPhoto] = useState(''), [look, setLook] = useState({ style: 'board', theme: 'sunset' })
  const [asked, setAsked] = useState([]), [pick, setPick] = useState({ style: '', theme: '' }), [id, setId] = useState(() => String(Date.now()))
  const uid = session?.user.id, key = `kade-drafts-${uid}`, [drafts, setDrafts] = useState([])
  const stored = () => { try { return JSON.parse(localStorage.getItem(key)) || [] } catch { return [] } }
  useEffect(() => { if (uid) setDrafts(stored()) }, [uid])
  useEffect(() => {
    if (!uid || !ai) return
    const list = [{ id, title: shop.name || idea.slice(0, 40) || 'Untitled shop', idea, shop, items, ai, answers, look, asked, pick }, ...stored().filter(d => d.id !== id)].slice(0, 20)
    setDrafts(list); try { localStorage.setItem(key, JSON.stringify(list)) } catch {}
  }, [ai, shop, items, answers, look])
  const openDraft = d => { if (busy) return; setId(d.id); setIdea(d.idea); setShop(d.shop); setItems(d.items); setAi(d.ai); setAnswers(d.answers); setLook(d.look); setAsked(d.asked); setPick(d.pick); setPhoto(''); setLog([]); setMsg(''); go(d.ai.questions.length ? 'build' : 'edit') }
  const fresh = () => { sessionStorage.removeItem('idea'); location.href = '/' }
  async function read(e) {
    const file = e?.target.files[0]; if (e ? !file : !(idea.trim() || photo)) return
    setBusy(true); setMsg(''); setLog([]); go('build')
    try {
      const image = file ? await shrink(file) : photo; setPhoto(image)
      const text = [idea, Object.entries(answers).map(([q, a]) => `${q} ${a}`).join('\n'), items.length ? 'Items so far: ' + JSON.stringify(items) : ''].join('\n').trim()
      const r = await fetch('/api/read', { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ image: image || undefined, text, asked, look: pick }) })
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || `Server error ${r.status}`)
      const reader = r.body.pipeThrough(new TextDecoderStream()).getReader()
      let buf = '', d
      for (;;) {
        const { value, done } = await reader.read(); if (done) break
        const lines = (buf + value).split('\n'); buf = lines.pop()
        for (const line of lines) {
          const e = JSON.parse(line); if (e.error) throw new Error(e.error)
          setLog(l => [...l, e.step]); if (e.result) d = e.result
        }
      }
      if (!d) throw new Error('Connection dropped. Press Try again.')
      setItems(d.items); setAi(d); setLook({ style: pick.style || d.style, theme: pick.theme || d.theme }); setAsked(a => [...a, ...d.questions.map(q => q.topic).filter(Boolean)])
      setShop(p => ({ ...p, name: p.name || d.shopName || '', hours: p.hours || d.hours, address: p.address || d.address, objective: p.objective || d.goal || 'Take orders on WhatsApp' }))
      if (!d.questions.length) go('edit')
      
    } catch (err) { setMsg(err.message) }
    setBusy(false)
  }
  const edit = (i, k, v) => setItems(items.map((x, n) => n === i ? { ...x, [k]: v } : x))

  async function publish() {
    const whatsapp = num(shop.whatsapp)
    if (shop.name.trim().length < 2 || !/^94\d{9}$/.test(whatsapp)) return setMsg('Add a shop name and a number like 077 123 4567.')
    if (!shop.objective.trim()) return setMsg('Tell us what this page should do for your shop.')
    if (items.some(x => !x.en || x.price === null || x.price === '')) return setMsg('Fill in every item name and price.')
    setBusy(true)
    const slug = (shop.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'kade') + '-' + Math.random().toString(36).slice(2, 6)
    const modules = [...new Set(['menu', 'orders', ...(ai?.modules || []), shop.instagram && 'instagram', shop.hours && 'hours', shop.address && 'map'].filter(Boolean))]
    const row = { ...shop, name: shop.name.trim(), whatsapp, slug, modules, instagram: shop.instagram.replace(/^@|.*instagram\.com\//, '').replace(/\/.*/, ''), brief: { tagline: ai?.tagline, about: ai?.about, highlights: ai?.highlights, faq: ai?.faq, ...look } }
    const { data, error } = await db.from('shops').insert(row).select().single()
    if (error) { setBusy(false); return setMsg(error.message) }
    const res = await db.from('items').insert(items.map(({ en, si, ta, price }) => ({ shop_id: data.id, en, si, ta, price })))
    if (res.error) { await db.from('shops').delete().eq('id', data.id); setBusy(false); return setMsg(res.error.message) }
    const url = `${location.origin}/s/${slug}`
    setLive({ url, qr: await QRCode.toDataURL(url, { width: 480 }) }); setBusy(false)
  }

  if (live) return <main className="board"><h1>Your shop is open</h1><img src={live.qr} alt="QR code for your shop" width="240" />
    <p><a href={live.url}>{live.url}</a></p><p>Print the code for your counter. Orders arrive on WhatsApp and in this shop’s own dashboard.</p><p><a href={`/s/${live.url.split('/s/')[1]}/dashboard`}>Open your shop dashboard</a></p></main>
  const side = <Side db={db} session={session} google={google} drafts={drafts} current={id} onOpen={openDraft} onNew={fresh} />
  const page = body => <div className="app">{side}<div className="content">{body}</div></div>
  if (view === 'build') return page(<main className="build">
    <section><h2>{busy ? 'KadeLink is cooking with its agents for you' : ai?.questions.length ? 'Your agents need a little more' : 'Build paused'}</h2>
      <ol aria-live="polite">{log.map((x, i) => <li key={i} className={busy && i === log.length - 1 ? 'now' : ''}>{x}</li>)}</ol>
      <p role="status">{msg}</p>
      {!busy && msg && <button onClick={() => read()}>Try again</button>}
      {!busy && !msg && ai?.questions.length > 0 && <>{ai.questions.map(({ q, options }) => <div key={q}><Field label={q} value={answers[q] || ''} onChange={e => setAnswers({ ...answers, [q]: e.target.value })} />
        {options.map(o => <button key={o} className="plain" aria-pressed={answers[q] === o} onClick={() => setAnswers({ ...answers, [q]: o })}>{o}</button>)}</div>)}
        <button onClick={() => read()}>Continue building</button></>}</section>
    <section className={`phone s-${look.style}`} aria-label="Live preview">
      <header className={`hero ${look.theme}`}><h1>{shop.name || 'Your kade'}</h1><p>{ai?.tagline?.en}</p></header>
      {busy ? [0, 1, 2].map(i => <div className="ghost" key={i} />) : <ul>{items.map((x, i) => <li key={i} style={{ animationDelay: `${i * .12}s` }}><span>{x.en}</span><i /><b>Rs. {x.price ?? '–'}</b></li>)}</ul>}</section>
  </main>)
  return page(<main className="home">
    <div className="top"><img className="logo" src="/logo.png" alt="KadeLink" />
    <h1>Your kade, online by tonight.</h1>
    <p>Describe your shop or photograph your price list. KadeLink’s agents build the rest.</p>
    <div className="pad">
      <textarea rows="3" aria-label="Describe your shop" placeholder="Bakery in Jaffna. Fish bun 80, tea 50…" value={idea} onChange={e => { setIdea(e.target.value); sessionStorage.setItem('idea', e.target.value) }} />
      {[['style', STYLES], ['theme', THEMES]].map(([k, list]) => <select key={k} aria-label={k} value={pick[k]} onChange={e => setPick({ ...pick, [k]: e.target.value })}>
        <option value="">Auto {k}</option>{list.map(v => <option key={v} value={v}>{v} {k}</option>)}</select>)}<br />
      {session === undefined ? null : !session ? <button onClick={google}>Sign in with Google to build</button>
        : <><label className="button">Photograph price list<input type="file" accept="image/*" onChange={read} disabled={busy} hidden /></label>
          <button onClick={() => read()} disabled={busy || !idea.trim()}>Build my shop</button></>}
    </div></div>
    <p role="status">{msg}</p>
    {!ai ? <Landing onExample={t => { setIdea(t); scrollTo({ top: 0, behavior: 'smooth' }) }} /> : <div className="editor">
      <Field label="Shop name" value={shop.name} onChange={e => set('name', e.target.value)} />
      <Field label="WhatsApp number for orders" inputMode="tel" value={shop.whatsapp} onChange={e => set('whatsapp', e.target.value)} />
      <Field label="Instagram (optional)" placeholder="@yourshop" value={shop.instagram} onChange={e => set('instagram', e.target.value)} />
      <Field label="Opening hours (optional)" value={shop.hours} onChange={e => set('hours', e.target.value)} />
      <Field label="Address (optional)" value={shop.address} onChange={e => set('address', e.target.value)} />
      <h2>Look</h2>
      {[['style', STYLES], ['theme', THEMES]].map(([k, list]) => <div key={k}>{list.map(v => <button key={v} className="plain" aria-pressed={look[k] === v} onClick={() => setLook({ ...look, [k]: v })}>{v}</button>)}</div>)}
      {ai.about && <p>{ai.about}</p>}
      {items.map((x, i) => <fieldset className="row" key={i}>
        {['en', 'si', 'ta'].map(k => <input key={k} aria-label={k} lang={k} value={x[k] || ''} onChange={e => edit(i, k, e.target.value)} />)}
        <input aria-label="price" type="number" min="0" placeholder="Rs." value={x.price ?? ''} onChange={e => edit(i, 'price', e.target.value)} />
        <button className="plain" onClick={() => setItems(items.filter((_, n) => n !== i))}>Remove item</button></fieldset>)}
      <button onClick={publish} disabled={busy}>Publish shop</button></div>}
  </main>)
}

function Shop({ slug }) {
  const [shop, setShop] = useState(), [lang, setLang] = useState('en'), [cart, setCart] = useState({}), [who, setWho] = useState({ name: '', phone: '', note: '' })
  useEffect(() => { db.from('shops').select('*, items(*)').eq('slug', slug).maybeSingle().then(({ data }) => setShop(data)) }, [slug])
  if (shop === undefined) return <main className="board">Opening…</main>
  if (!shop) return <main className="board">No shop at this link. Check the address.</main>
  const picked = shop.items.filter(x => cart[x.id] > 0), total = picked.reduce((s, x) => s + x.price * cart[x.id], 0)
  const add = (id, d) => setCart({ ...cart, [id]: Math.max(0, (cart[id] || 0) + d) })
  async function order() {
    if (!who.name.trim()) return alert2('Add your name so the shop knows who to call.')
    const lines = picked.map(x => ({ name: x.en, qty: cart[x.id], price: x.price }))
    const { data: id, error } = await db.rpc('place_order', { p_shop: shop.id, p_customer: who.name, p_phone: who.phone, p_note: who.note, p_lines: picked.map(x => ({ id: x.id, qty: cart[x.id] })) })
    if (error) return alert2('Could not send the order. Try again in a minute.')
    const text = `Order #${id.slice(0, 4).toUpperCase()} for ${shop.name}\nName: ${who.name}${who.phone ? '\nPhone: ' + who.phone : ''}\n${lines.map(l => `${l.qty} x ${l.name}`).join('\n')}\nTotal Rs. ${total}${who.note ? '\nNote: ' + who.note : ''}`
    location.href = `https://wa.me/${shop.whatsapp}?text=${encodeURIComponent(text)}`
  }
  const alert2 = m => document.getElementById('err').textContent = m
  const has = m => shop.modules.includes(m)
  return <main className={`board s-${shop.brief?.style || 'board'}`} lang={lang}>
    <header className={`hero ${shop.brief?.theme || 'sunset'}`}>
      {shop.video && <video src={shop.video} autoPlay muted loop playsInline />}
      <h1>{shop.name}</h1><p>{shop.brief?.tagline?.[lang]}</p></header>
    <nav>{[['en', 'English'], ['si', 'සිංහල'], ['ta', 'தமிழ்']].map(([k, l]) => <button key={k} className="plain" aria-pressed={lang === k} onClick={() => setLang(k)}>{l}</button>)}</nav>
    {has('hours') && shop.hours && <p>Open: {shop.hours}</p>}
    {has('map') && shop.address && <p><a href={`https://www.google.com/maps/search/${encodeURIComponent(shop.address)}`}>{shop.address}</a></p>}
    {has('instagram') && /^[\w.]{1,30}$/.test(shop.instagram || '') && <p><a href={`https://instagram.com/${shop.instagram}`}>Follow @{shop.instagram} on Instagram</a></p>}
    <ul>{shop.items.filter(x => x.available).map(x => <li key={x.id} className={cart[x.id] ? 'on' : ''}><span>{x[lang] || x.en}</span><i /><b>Rs. {x.price}</b>
      <span className="qty"><button className="step" aria-label="less" onClick={() => add(x.id, -1)}>−</button>{cart[x.id] || 0}<button className="step" aria-label="more" onClick={() => add(x.id, 1)}>+</button></span></li>)}</ul>
    {shop.brief?.about && <><h2>About us</h2><p>{shop.brief.about}</p><ul className="points">{shop.brief.highlights?.map(h => <li key={h}>{h}</li>)}</ul></>}
    {shop.brief?.faq?.map(f => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}
    {total > 0 && <section className="order">
      <input placeholder="Your name" value={who.name} onChange={e => setWho({ ...who, name: e.target.value })} />
      <input placeholder="Your phone (optional)" inputMode="tel" value={who.phone} onChange={e => setWho({ ...who, phone: e.target.value })} />
      <input placeholder="Note (optional)" value={who.note} onChange={e => setWho({ ...who, note: e.target.value })} />
      <p id="err" role="alert" /><small>Your name and phone go only to this shop.</small><button onClick={order}>Send order on WhatsApp, Rs. {total}</button></section>}
  </main>
}

function Mfa({ onDone }) {
  const [step, setStep] = useState('check'), [code, setCode] = useState(''), [f, setF] = useState(), [msg, setMsg] = useState('')
  useEffect(() => { (async () => {
    const { data: a } = await db.auth.mfa.getAuthenticatorAssuranceLevel()
    if (a.currentLevel === 'aal2') return onDone()
    const { data } = await db.auth.mfa.listFactors(), t = data.totp[0]
    if (t) { setF({ id: t.id }); setStep('verify') } else setStep('offer')
  })() }, [])
  async function enroll() {
    const { data, error } = await db.auth.mfa.enroll({ factorType: 'totp' })
    if (error) return setMsg(error.message); setF({ id: data.id, qr: data.totp.qr_code }); setStep('verify')
  }
  async function verify() {
    const { error } = await db.auth.mfa.challengeAndVerify({ factorId: f.id, code })
    error ? setMsg('Wrong code. Check your authenticator app.') : onDone()
  }
  if (step === 'check') return <main className="board">Checking…</main>
  if (step === 'offer') return <main className="board"><h1>Add a second step</h1><p>Protect your orders with a 6-digit code from an authenticator app.</p>
    <button onClick={enroll}>Set up code</button> <button className="plain" onClick={onDone}>Not now</button><p>{msg}</p></main>
  return <main className="board"><h1>Enter your code</h1>{f.qr && <><p>Scan with Google Authenticator, then type the code.</p><img src={f.qr} alt="Authenticator QR code" width="200" /></>}
    <input inputMode="numeric" maxLength="6" value={code} onChange={e => setCode(e.target.value)} /><button onClick={verify}>Verify</button><p role="alert">{msg}</p></main>
}

function App() {
  const session = useSession(), path = location.pathname, m = path.match(/^\/s\/([a-z0-9-]+)/)
  if (m && path.includes('/dashboard')) return session === undefined ? null : session ? <Dashboard db={db} session={session} slug={m[1]} Mfa={Mfa} /> : <main className="board"><h1>Owner sign in</h1><button onClick={google}>Sign in with Google</button></main>
  if (m) return <Shop slug={m[1]} />
  return <Create session={session} />
}
createRoot(document.getElementById('root')).render(<App />)
