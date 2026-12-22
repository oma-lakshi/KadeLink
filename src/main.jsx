import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import QRCode from 'qrcode'
import './style.css'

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

  async function read(e) {
    const file = e.target.files[0]; if (!file) return
    setBusy(true); setMsg('Reading your photo…')
    try {
      const r = await fetch('/api/read', { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ image: await shrink(file) }) })
      const d = await r.json(); if (!r.ok) throw new Error(d.error)
      setItems(d.items || []); setAi(d); if (d.shopName && !shop.name) set('name', d.shopName)
      setMsg(d.items?.length ? 'Check every name and price.' : 'No menu found. Answer a few questions instead.')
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
    const row = { ...shop, name: shop.name.trim(), whatsapp, slug, modules, instagram: shop.instagram.replace(/^@|.*instagram\.com\//, '').replace(/\/.*/, ''), brief: { answers, notes: ai?.notes || [] } }
    const { data, error } = await db.from('shops').insert(row).select().single()
    if (error) { setBusy(false); return setMsg(error.message) }
    const res = await db.from('items').insert(items.map(({ en, si, ta, price }) => ({ shop_id: data.id, en, si, ta, price })))
    if (res.error) { await db.from('shops').delete().eq('id', data.id); setBusy(false); return setMsg(res.error.message) }
    const url = `${location.origin}/s/${slug}`
    setLive({ url, qr: await QRCode.toDataURL(url, { width: 480 }) }); setBusy(false)
  }

  if (live) return <main className="board"><h1>Your shop is open</h1><img src={live.qr} alt="QR code for your shop" width="240" />
    <p><a href={live.url}>{live.url}</a></p><p>Print the code for your counter. Orders arrive on WhatsApp and in your <a href="/dashboard">dashboard</a>.</p></main>
  return <main className="board">
    <h1>Photograph your price list or sketch your site.</h1>
    <p>Sinhala, Tamil and English. Orders go straight to your WhatsApp.</p>
    {session === undefined ? null : !session ? <button onClick={google}>Sign in with Google</button>
      : <><label className="button">Take a photo<input type="file" accept="image/*" onChange={read} disabled={busy} hidden /></label>{' '}
        <a href="/dashboard">Dashboard</a>
        <button className="plain" onClick={() => setAi({ questions: ['What should this page do for your shop?'], modules: [] })}>No photo? Answer questions instead</button></>}
    <p role="status">{msg}</p>
    {ai && <>
      <Field label="Shop name" value={shop.name} onChange={e => set('name', e.target.value)} />
      <Field label="WhatsApp number for orders" inputMode="tel" value={shop.whatsapp} onChange={e => set('whatsapp', e.target.value)} />
      <Field label="What should this page do for your shop?" value={shop.objective} onChange={e => set('objective', e.target.value)} />
      <Field label="Instagram (optional)" placeholder="@yourshop" value={shop.instagram} onChange={e => set('instagram', e.target.value)} />
      <Field label="Opening hours (optional)" value={shop.hours} onChange={e => set('hours', e.target.value)} />
      <Field label="Address (optional)" value={shop.address} onChange={e => set('address', e.target.value)} />
      {(ai.questions || []).map(q => <Field key={q} label={q} value={answers[q] || ''} onChange={e => setAnswers({ ...answers, [q]: e.target.value })} />)}
      {ai.notes?.length > 0 && <p>Sketched, but not built yet: {ai.notes.join('; ')}.</p>}
      {items.map((x, i) => <fieldset className="row" key={i}>
        {['en', 'si', 'ta'].map(k => <input key={k} aria-label={k} lang={k} value={x[k] || ''} onChange={e => edit(i, k, e.target.value)} />)}
        <input aria-label="price" type="number" min="0" placeholder="Rs." value={x.price ?? ''} onChange={e => edit(i, 'price', e.target.value)} />
        <button className="plain" onClick={() => setItems(items.filter((_, n) => n !== i))}>Remove item</button></fieldset>)}
      <button onClick={publish} disabled={busy}>Publish shop</button></>}
  </main>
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
  return <main className="board" lang={lang}>
    <h1>{shop.name}</h1>
    <nav>{[['en', 'English'], ['si', 'සිංහල'], ['ta', 'தமிழ்']].map(([k, l]) => <button key={k} className="plain" aria-pressed={lang === k} onClick={() => setLang(k)}>{l}</button>)}</nav>
    {has('hours') && shop.hours && <p>Open: {shop.hours}</p>}
    {has('map') && shop.address && <p><a href={`https://www.google.com/maps/search/${encodeURIComponent(shop.address)}`}>{shop.address}</a></p>}
    {has('instagram') && /^[\w.]{1,30}$/.test(shop.instagram || '') && <p><a href={`https://instagram.com/${shop.instagram}`}>Follow @{shop.instagram} on Instagram</a></p>}
    <ul>{shop.items.filter(x => x.available).map(x => <li key={x.id} className={cart[x.id] ? 'on' : ''}><span>{x[lang] || x.en}</span><i /><b>Rs. {x.price}</b>
      <span className="qty"><button className="step" aria-label="less" onClick={() => add(x.id, -1)}>−</button>{cart[x.id] || 0}<button className="step" aria-label="more" onClick={() => add(x.id, 1)}>+</button></span></li>)}</ul>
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

function Dashboard({ session }) {
  const [ok, setOk] = useState(false), [shop, setShop] = useState(), [orders, setOrders] = useState([]), [qr, setQr] = useState('')
  const load = async () => {
    const { data } = await db.from('shops').select('*, items(*)').eq('owner', session.user.id).order('created_at').limit(1).maybeSingle()
    setShop(data); if (!data) return
    const o = await db.from('orders').select('*').eq('shop_id', data.id).order('created_at', { ascending: false }).limit(50); setOrders(o.data || [])
    setQr(await QRCode.toDataURL(`${location.origin}/s/${data.slug}`, { width: 320 }))
  }
  useEffect(() => { if (ok) { load(); const t = setInterval(load, 15000); return () => clearInterval(t) } }, [ok])
  if (!ok) return <Mfa onDone={() => setOk(true)} />
  if (shop === undefined) return <main className="board">Loading…</main>
  if (!shop) return <main className="board"><h1>No shop yet</h1><a href="/">Create your shop</a></main>
  const patch = async (t, id, v) => { await db.from(t).update(v).eq('id', id); load() }
  const today = orders.filter(o => o.created_at.slice(0, 10) === new Date().toISOString().slice(0, 10))
  return <main className="board"><h1>{shop.name}</h1>
    <p>{today.length} orders today, Rs. {today.reduce((s, o) => s + +o.total, 0)}</p>
    <p><a href={`/s/${shop.slug}`}>Open shop page</a> <button className="plain" onClick={() => db.auth.signOut().then(() => location.assign('/'))}>Sign out</button></p>
    <h2>Orders</h2>{orders.length === 0 && <p>No orders yet. Print your QR code and put it on the counter.</p>}
    {orders.map(o => <fieldset key={o.id}><b>#{o.id.slice(0, 4).toUpperCase()} {o.customer}</b> Rs. {o.total}
      <br />{o.lines.map(l => `${l.qty} x ${l.name}`).join(', ')}{o.note && <><br />Note: {o.note}</>}
      {o.phone && <><br /><a href={`tel:${o.phone.replace(/[^\d+]/g, '')}`}>{o.phone}</a></>}<br />
      {['new', 'preparing', 'done'].map(s => <button key={s} className="plain" aria-pressed={o.status === s} onClick={() => patch('orders', o.id, { status: s })}>{s}</button>)}</fieldset>)}
    <h2>Menu</h2>{shop.items.map(x => <fieldset key={x.id}>{x.en}{' '}
      <input aria-label={`price of ${x.en}`} type="number" defaultValue={x.price} onBlur={e => patch('items', x.id, { price: e.target.value })} />
      <button className="plain" onClick={() => patch('items', x.id, { available: !x.available })}>{x.available ? 'Mark sold out' : 'Back in stock'}</button></fieldset>)}
    {qr && <><h2>Counter QR</h2><img src={qr} alt="Shop QR code" width="200" /></>}
  </main>
}

function App() {
  const session = useSession(), path = location.pathname, m = path.match(/^\/s\/([a-z0-9-]+)/)
  if (m) return <Shop slug={m[1]} />
  if (path.startsWith('/dashboard')) return session === undefined ? null : session ? <Dashboard session={session} /> : <main className="board"><h1>Owner sign in</h1><button onClick={google}>Sign in with Google</button></main>
  return <Create session={session} />
}
createRoot(document.getElementById('root')).render(<App />)
