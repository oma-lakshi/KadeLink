import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import QRCode from 'qrcode'
import './style.css'
import { Side, Landing, STYLES, THEMES } from './Shell.jsx'
import Shop, { ShopView } from './Site.jsx'
import Survey from './Survey.jsx'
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
  const img = await createImageBitmap(file), k = Math.min(1, 2000 / Math.max(img.width, img.height))
  const c = Object.assign(document.createElement('canvas'), { width: img.width * k, height: img.height * k })
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
  return c.toDataURL('image/jpeg', 0.9).split(',')[1]
}
const Field = ({ label, ...p }) => <label className="f">{label}<input {...p} /></label>

function Create({ session }) {
  const [items, setItems] = useState([]), [ai, setAi] = useState(null), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false)
  const [shop, setShop] = useState({ name: '', whatsapp: '', instagram: '', objective: '', hours: '', address: '', email: '' })
  const [answers, setAnswers] = useState({}), [live, setLive] = useState(null)
  const set = (k, v) => setShop({ ...shop, [k]: v })

  const [log, setLog] = useState([]), [view, setView] = useState('edit')
  useEffect(() => { const back = () => setView(location.pathname === '/build' ? 'build' : 'edit'); addEventListener('popstate', back); return () => removeEventListener('popstate', back) }, [])
  const go = v => { history.pushState({}, '', v === 'build' ? '/build' : '/'); setView(v); scrollTo(0, 0) }
  const [idea, setIdea] = useState(() => sessionStorage.getItem('idea') || ''), [photo, setPhoto] = useState(''), [look, setLook] = useState({ style: 'board', theme: 'sunset' })
  const [asked, setAsked] = useState([]), [pick, setPick] = useState({ style: '', theme: '' }), [id, setId] = useState(() => String(Date.now()))
  const uid = session?.user.id, key = `kade-drafts-${uid}`, [drafts, setDrafts] = useState([])
  const [pub, setPub] = useState(''), [mine, setMine] = useState([])
  useEffect(() => { if (uid) db.from('shops').select('name,slug').eq('owner', uid).then(({ data }) => setMine(data || [])) }, [uid])
  const done = mine.find(s => s.slug === pub || s.name === shop.name.trim())
  const stored = () => { try { return JSON.parse(localStorage.getItem(key)) || [] } catch { return [] } }
  useEffect(() => { if (uid) setDrafts(stored()) }, [uid])
  useEffect(() => {
    if (!uid || !ai) return
    const list = [{ id, title: shop.name || idea.slice(0, 40) || 'Untitled shop', idea, shop, items, ai, answers, look, asked, pick, slug: pub }, ...stored().filter(d => d.id !== id)].slice(0, 20)
    setDrafts(list); try { localStorage.setItem(key, JSON.stringify(list)) } catch {}
  }, [ai, shop, items, answers, look])
  const openDraft = d => { if (busy) return; setId(d.id); setPub(d.slug || ''); setIdea(d.idea); setShop(d.shop); setItems(d.items); setAi(d.ai); setAnswers(d.answers); setLook(d.look); setAsked(d.asked); setPick(d.pick); setPhoto(''); setLog([]); setMsg(''); go(d.ai.questions.length ? 'build' : 'edit') }
  const fresh = () => { sessionStorage.removeItem('idea'); location.href = '/' }
  async function read(e) {
    const file = e?.target.files[0]; if (e ? !file : !(idea.trim() || photo)) return
    if (e) e.target.value = ''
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
      setShop(p => ({ ...p, name: p.name || d.shopName || '', hours: p.hours || d.hours, address: p.address || d.address, email: p.email || d.email, objective: p.objective || d.goal || 'Take orders on WhatsApp' }))
      if (!d.questions.length) go('edit')
      
    } catch (err) { setMsg(err.message) }
    setBusy(false)
  }
  const edit = (i, k, v) => setItems(items.map((x, n) => n === i ? { ...x, [k]: v } : x))

  async function publish() {
    const whatsapp = num(shop.whatsapp)
    if (shop.name.trim().length < 2 || !/^94\d{9}$/.test(whatsapp)) return setMsg('Add a shop name and a number like 077 123 4567.')
    if (!shop.objective.trim()) return setMsg('Tell us what this page should do for your shop.')
    setBusy(true)
    const slug = (shop.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'kade') + '-' + Math.random().toString(36).slice(2, 6)
    const modules = [...new Set(['menu', 'orders', ...(ai?.modules || []), shop.instagram && 'instagram', shop.hours && 'hours', shop.address && 'map'].filter(Boolean))]
    const row = { ...shop, name: shop.name.trim(), whatsapp, slug, modules, instagram: shop.instagram.replace(/^@|.*instagram\.com\//, '').replace(/\/.*/, ''), brief: { tagline: ai?.tagline, about: ai?.about, highlights: ai?.highlights, faq: ai?.faq, ...look } }
    if (ai?.page) row.page = ai.page
    const { data, error } = await db.from('shops').insert(row).select().single()
    if (error) { setBusy(false); return setMsg(error.message) }
    try { localStorage.setItem(key, JSON.stringify(stored().map(d => d.id === id ? { ...d, slug } : d))) } catch {}
    const rows = items.filter(x => x.en && x.price != null).map(x => ({ shop_id: data.id, en: x.en, si: x.si, ta: x.ta, price: x.price }))
    if (rows.length) { const r = await db.from('items').insert(rows); if (r.error) alert('Shop published, but products were not saved: ' + r.error.message) }
    location.href = `/s/${slug}/dashboard`
  }

  const side = <Side db={db} session={session} google={google} drafts={drafts} current={id} onOpen={openDraft} onNew={fresh} onDelete={x => { const list = stored().filter(d => d.id !== x); localStorage.setItem(key, JSON.stringify(list)); setDrafts(list); if (x === id) fresh() }} />
  const page = body => <div className="app">{side}<div className="content">{body}</div></div>
  if (view === 'build' && !busy && !msg && ai?.questions.length) return page(<Survey key={id} questions={ai.questions} answers={answers} setAnswers={setAnswers} onDone={() => read()} />)
  if (view === 'build') return page(<main className="build">
    <section><h2>{busy ? 'KadeLink is cooking with its agents for you' : ai?.questions.length ? 'Your agents need a little more' : 'Build paused'}</h2>
      <ol aria-live="polite">{log.map((x, i) => <li key={i} className={busy && i === log.length - 1 ? 'now' : ''}>{x}</li>)}</ol>
      <p role="status">{msg}</p>
      {!busy && msg && <button onClick={() => read()}>Try again</button>}</section>
    <section className={`phone s-${look.style}`} aria-label="Live preview">
      <header className={`hero ${look.theme}`}><h1>{shop.name || 'Your kade'}</h1><p>{ai?.tagline?.en}</p></header>
      {busy || !items.length ? [0, 1, 2].map(i => <div className="ghost" key={i} />) : <ul>{items.map((x, i) => <li key={i} style={{ animationDelay: `${i * .12}s` }}><span>{x.en}</span><i /><b>Rs. {x.price ?? '–'}</b></li>)}</ul>}</section>
  </main>)
  return page(<main className="home">
    <div className="top"><img className="logo" src="/logo.png" alt="KadeLink" />
    <h1>Your kade, online by tonight.</h1>
    <p>Describe your shop or photograph a sketch of the site you want. KadeLink’s agents build the rest.</p>
    <div className="pad">
      <textarea rows="3" aria-label="Describe your shop" placeholder="Bakery in Jaffna. Fish bun 80, tea 50…" value={idea} onChange={e => { setIdea(e.target.value); sessionStorage.setItem('idea', e.target.value) }} />
      {[['style', STYLES], ['theme', THEMES]].map(([k, list]) => <select key={k} aria-label={k} value={pick[k]} onChange={e => setPick({ ...pick, [k]: e.target.value })}>
        <option value="">Auto {k}</option>{list.map(v => <option key={v} value={v}>{v} {k}</option>)}</select>)}<br />
      {session === undefined ? null : !session ? <button onClick={google}>Sign in with Google to build</button>
        : <><label className="button">Photograph a sketch<input type="file" accept="image/*" onChange={read} disabled={busy} hidden /></label>
          <button onClick={() => read()} disabled={busy || !idea.trim()}>Build my shop</button></>}
    </div></div>
    <p role="status">{msg}</p>
    {mine.length > 0 && <section><h2>Your shops</h2>{mine.map(s => <p key={s.slug}><b>{s.name}</b><br /><a href={`/s/${s.slug}`}>{location.host}/s/{s.slug}</a><br /><a href={`/s/${s.slug}/dashboard`}>Dashboard</a></p>)}</section>}
    {!ai ? <Landing onExample={t => { setIdea(t); scrollTo({ top: 0, behavior: 'smooth' }) }} /> : <div className="editor">
      <Field label="Shop name" value={shop.name} onChange={e => set('name', e.target.value)} />
      <Field label="WhatsApp number for orders" inputMode="tel" value={shop.whatsapp} onChange={e => set('whatsapp', e.target.value)} />
      <Field label="Instagram (optional)" placeholder="@yourshop" value={shop.instagram} onChange={e => set('instagram', e.target.value)} />
      <Field label="Opening hours (optional)" value={shop.hours} onChange={e => set('hours', e.target.value)} />
      <Field label="Address (optional)" value={shop.address} onChange={e => set('address', e.target.value)} />
      <h2>Look</h2>
      {[['style', STYLES], ['theme', THEMES]].map(([k, list]) => <div key={k}>{list.map(v => <button key={v} className="plain" aria-pressed={look[k] === v} onClick={() => setLook({ ...look, [k]: v })}>{v}</button>)}</div>)}
      {ai.about && <p>{ai.about}</p>}
      <Field label="Contact email (optional)" type="email" value={shop.email} onChange={e => set('email', e.target.value)} />
      {ai.page && <ShopView db={db} preview shop={{ ...shop, page: ai.page, items: items.map((x, i) => ({ ...x, id: i, available: true, price: x.price ?? 0 })) }} />}
      <p>Check products and prices in your dashboard after publishing.</p>
      {done ? <p><b>Published.</b> <a href={`/s/${done.slug}`}>{location.host}/s/{done.slug}</a><br /><a href={`/s/${done.slug}/dashboard`}>Open dashboard</a></p>
        : <button onClick={publish} disabled={busy}>Publish shop</button>}</div>}
  </main>)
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
    const all = (await db.auth.mfa.listFactors()).data?.all || []
    for (const x of all.filter(x => x.status !== 'verified')) await db.auth.mfa.unenroll({ factorId: x.id })
    const { data, error } = await db.auth.mfa.enroll({ factorType: 'totp' })
    if (error) return setMsg(error.message); setF({ id: data.id, qr: data.totp.qr_code }); setStep('verify')
  }
  async function verify() {
    const { error } = await db.auth.mfa.challengeAndVerify({ factorId: f.id, code })
    error ? setMsg('Wrong code. Check your authenticator app.') : onDone()
  }
  if (step === 'check') return <main className="board">Checking…</main>
  if (step === 'offer') return <main className="board"><h1>Add a second step</h1><p>Protect your orders with a 6-digit code from an authenticator app.</p>
    <button onClick={enroll}>Set up code</button><p>{msg}</p></main>
  return <main className="board"><h1>Enter your code</h1>{f.qr && <><p>Scan with Google Authenticator, then type the code.</p><img src={f.qr} alt="Authenticator QR code" width="200" /></>}
    <input inputMode="numeric" maxLength="6" value={code} onChange={e => setCode(e.target.value)} /><button onClick={verify}>Verify</button><p role="alert">{msg}</p></main>
}

function App() {
  const session = useSession(), path = location.pathname, m = path.match(/^\/s\/([a-z0-9-]+)/)
  if (m && path.includes('/dashboard')) return session === undefined ? null : session ? <Dashboard db={db} session={session} slug={m[1]} Mfa={Mfa} /> : <main className="board"><h1>Owner sign in</h1><button onClick={google}>Sign in with Google</button></main>
  if (m) return <Shop db={db} slug={m[1]} />
  return <Create session={session} />
}
createRoot(document.getElementById('root')).render(<App />)
