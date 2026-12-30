import { createRoot } from 'react-dom/client'
import { useEffect, useState , useRef } from 'react'
import { createClient } from '@supabase/supabase-js'
import Building from './Building.jsx'
import './style.css'
import './fx.css'
import './theme.js'
import Home from './Home.jsx'
import { limit, say, oops } from './notices.js'
import Turnstile, { CHECK } from './Turnstile.jsx'
import Oops, { Guard } from './Oops.jsx'
import BuildPanel from './BuildPanel.jsx'
import { Side, STYLES, THEMES } from './Shell.jsx'
import Shop, { ShopView } from './Site.jsx'
import Survey from './Survey.jsx'
import Dashboard from './Dashboard.jsx'
import { uploadPhoto } from './Products.jsx'
import { Thumb } from './Upload.jsx'
import { load, keep, drop } from './save.js'

const db = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_KEY)
const google = () => db.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.href } }).then(({ error }) => error && say('Could not open Google sign-in', 'Check your connection, then try again.'))
// null means the check itself failed (slow network, token still refreshing)
async function verified() {
  for (let i = 0; i < 4; i++) {
    const { data, error } = await db.rpc('mfa_ok')
    if (!error) return !!data
    await new Promise(ok => setTimeout(ok, 800 * (i + 1)))
  }
  return null
}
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

addEventListener('keydown', e => {
  const el = e.composedPath()[0]
  if (e.key !== 'Enter' || e.isComposing || el.tagName !== 'INPUT') return
  e.preventDefault(); const go = el.closest('[data-enter]')?.querySelector('[data-go]'); go ? go.click() : el.blur()
})

const NOTES = { unsafe: 'KadeLink left out a request that could put data or security at risk.', unmet: 'One of your extra requests could not be added. KadeLink websites do not support it yet.', unchecked: 'Your extra requests could not be checked, so they were left out.' }

function Create({ session }) {
  const [ready, setReady] = useState(false), [step, setStep] = useState(0), [times, setTimes] = useState({}), seenNotes = useRef(''), polling = useRef(false)
  const [items, setItems] = useState([]), [ai, setAi] = useState(null), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false)
  const [shop, setShop] = useState({ name: '', whatsapp: '', instagram: '', objective: '', hours: '', address: '', email: '' })
  const [answers, setAnswers] = useState({}), [live, setLive] = useState(null)
  const set = (k, v) => setShop({ ...shop, [k]: v })

  const [log, setLog] = useState([]), [view, setView] = useState(location.pathname === '/build' ? 'build' : 'edit')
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
  const openDraft = d => { if (busy) return; setId(d.id); setPub(d.slug || ''); setIdea(d.idea); setShop(d.shop); setItems(d.items); setAi(d.ai); setAnswers(d.answers); setLook(d.look); setAsked(d.asked); setPick(d.pick); setPhoto(''); setLog([]); setMsg(''); setStep(0); setStory({}); setLogo([]); setShots([]); setLogoBg(''); if (d.slug) location.href = `/s/${d.slug}/dashboard`; else go('build') }
  const wip = `wip-${uid}`
  const fresh = async () => { sessionStorage.removeItem('idea'); await drop(wip); if (uid) await api('DELETE').catch(() => {}); location.href = '/' }
  async function api(method, body) {
    const { data } = await db.auth.getSession()
    const r = await fetch('/api/job', { method, headers: { Authorization: `Bearer ${data.session?.access_token}` }, body: body && JSON.stringify(body) })
    const j = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(j.error || `Server error ${r.status}`)
    return j
  }
  // show what the background job is doing until it ends; safe to call after a reload
  const busyCount = useRef(0)
  async function follow() {
    if (polling.current) return
    polling.current = true; setBusy(true); setMsg('')
    for (let misses = 0; ;) {
      let res
      try { res = await api('GET'); misses = 0 } catch (e) {
        if (++misses > 30) { setMsg('Lost connection. Your build keeps going: refresh to check it.'); break }
      }
      const job = res?.job
      if (res && !job) break
      if (job) {
        const local = t => t && t + Date.now() - res.now
        const waits = job.steps.filter(x => /busy, switching/.test(x.step)).length
        if (waits > busyCount.current && job.status === 'running') say('Our agents are busy', 'Trying a backup. This may take a little longer.')
        busyCount.current = waits
        setLog(job.steps.map(x => x.step).filter(x => !/busy, switching/.test(x))); setTimes({ start: local(job.at), design: local(job.steps.find(x => /Design agent/.test(x.step))?.t) })
        if (String(job.notes) !== seenNotes.current) { seenNotes.current = String(job.notes); setNotes(job.notes) }
        if (job.status === 'error') { setMsg(job.error); if (job.reset) setTimeout(() => limit('You have used today’s AI builds', job.reset), 0); break }
        if (job.status === 'done') {
          if (job.kind === 'build') {
            try { localStorage.setItem(key, JSON.stringify(stored().map(x => x.id === job.draft ? { ...x, slug: job.slug } : x))) } catch {}
            if (job.warn) alert(job.warn)
            await drop(wip); await api('DELETE').catch(() => {})
            location.href = `/s/${job.slug}/dashboard`; return
          }
          const d = job.result
          setItems(d.items); setAi(d); setAnswers({}); setStep(0)
          setShop(p => ({ ...p, name: p.name || d.shopName || '', hours: p.hours || d.hours, address: p.address || d.address, email: p.email || d.email, objective: d.goal || 'Take orders on WhatsApp' }))
          await api('DELETE').catch(() => {}); break
        }
      }
      await new Promise(ok => setTimeout(ok, 1500))
    }
    polling.current = false; setBusy(false)
  }
  useEffect(() => { if (msg) oops(msg) }, [msg])
  const [notes, setNotes] = useState([])
  const [logo, setLogo] = useState([]), [shots, setShots] = useState([]), [story, setStory] = useState({}), [logoBg, setLogoBg] = useState('')
  const uploads = useRef(new Map()), [sent, setSent] = useState([])
  // each picture is uploaded once, even if the build is retried
  const up = (f, isLogo) => {
    if (!uploads.current.has(f)) uploads.current.set(f, uploadPhoto(db, session.user.id, f, isLogo).then(url => { setSent(s => [...s, f]); return url }, e => { uploads.current.delete(f); throw e }))
    return uploads.current.get(f)
  }
  async function attach(file) { try { setPhoto(await shrink(file)); setMsg('') } catch { setMsg('Could not open that image.') } }
  async function read() {
    if (busy || !session || !(idea.trim() || photo)) return
    setBusy(true); setMsg(''); setLog([]); setTimes({ start: Date.now() }); setAi(null); go('build')
    try { await api('POST', { kind: 'read', draft: id, body: { image: photo || undefined, text: idea } }); follow() }
    catch (err) { setMsg(err.message); setBusy(false) }
  }
  async function finish() {
    if (busy) return
    setBusy(true); setMsg(''); setNotes([]); seenNotes.current = ''; setLog(['Design agent: uploading your pictures']); setTimes({ start: Date.now(), design: Date.now() })
    try {
      await db.auth.refreshSession() // a fresh sign-in token, so it cannot run out before publishing
      const [logoUrl, gallery] = await Promise.all([logo[0] && up(logo[0], true), Promise.all(shots.slice(0, 5).map(f => up(f)))])
      const slug = (shop.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'kade') + '-' + Math.random().toString(36).slice(2, 6)
      const design = { ...(logoUrl && { logo: logoUrl, ...(logoBg && { logoBg }) }), gallery, cats: Object.fromEntries(items.filter(i => i.cat).map(i => [i.en, i.cat])), links: (story.links || '').split(/\s+/).filter(Boolean).map(u => u.replace(/^(https?:\/\/)?/, 'https://')).filter(u => u.includes('.')).slice(0, 6), ...(story.how && { story: story.how.slice(0, 500) }), ...(story.festive === 'yes' && { festive: { on: true } }) }
      const row = { design, ...shop, name: shop.name.trim(), whatsapp: num(shop.whatsapp), slug, modules: ['menu', 'orders'], instagram: shop.instagram.replace(/^@|.*instagram\.com\//, '').replace(/\/.*/, '') || null }
      const rows = items.filter(x => x.en && x.price != null).map(x => ({ en: x.en, si: x.si, ta: x.ta, price: x.price }))
      await api('POST', { kind: 'build', draft: id, publish: { row, items: rows }, body: { build: { name: shop.name, hours: shop.hours, address: shop.address, goal: shop.objective, story: { ...story, how: undefined, festive: undefined }, hasLogo: !!logo.length, photoCount: shots.length, idea, answers, ref: look.ref, photo: ai.seen, items: items.map(i => [i.en, i.price]) } } })
      follow()
    } catch (err) { setMsg(err.message); setBusy(false) }
  }
  // bring back unfinished work, then rejoin a build that is still running or finished while away
  useEffect(() => {
    if (!uid) return
    load(wip).then(async w => {
      if (w) {
        setId(w.id); setPub(w.pub); setIdea(w.idea); setShop(w.shop); setItems(w.items); setAi(w.ai); setAnswers(w.answers); setStory(w.story); setLogo(w.logo); setShots(w.shots); setLogoBg(w.logoBg); setLook(w.look); setAsked(w.asked); setPick(w.pick); setPhoto(w.photo); setStep(w.step)
        if (w.view === 'build') go('build')
      }
      const res = await api('GET').catch(() => null)
      if (res?.job) { go('build'); follow() }
      setReady(true)
    })
  }, [uid])
  useEffect(() => { if (ready) keep(wip, { id, pub, idea, shop, items, ai, answers, story, logo, shots, logoBg, look, asked, pick, photo, step, view }) }, [ready, id, pub, idea, shop, items, ai, answers, story, logo, shots, logoBg, look, asked, pick, photo, step, view])
  const field = (k, q, extra) => ({ q, value: shop[k], set: v => set(k, v), ...extra })
  const tell = (k, q, extra) => ({ q, value: story[k] || '', set: v => setStory(s => ({ ...s, [k]: v })), skip: true, ...extra })
  const steps = ai && [
    { q: 'Add your shop logo', files: logo, setFiles: setLogo, bg: logoBg, setBg: setLogoBg, name: shop.name, skip: true },
    { q: 'Add a few photos of your shop or products (up to 5)', files: shots, setFiles: setShots, many: true, skip: true },
    field('name', 'What is your shop called?', { check: v => v.trim().length > 1, error: 'Type your shop name.' }),
    ...ai.questions.filter(q => !['name', 'hours', 'address', 'email', 'look'].includes(q.topic)).map(q => ({ q: q.q, value: answers[q.q] || '', set: v => setAnswers(a => ({ ...a, [q.q]: v })), options: q.options.map(o => [o, o]) })),
    tell('since', 'When did you first start the shop?'),
    tell('how', 'How did it all begin?', { long: true }),
    tell('best', 'What do customers love most?'),
    tell('special', 'What makes your shop different?', { long: true }),
    field('whatsapp', 'WhatsApp number for orders?', { check: v => /^94\d{9}$/.test(num(v)), error: 'Use a number like 077 123 4567.' }),
    field('hours', 'Opening hours? (optional)'),
    field('address', 'Where is the shop? Add your Google Maps link too if you like. Online only? Skip this.', { skip: true, clearOnSkip: true }),
    field('instagram', 'Instagram name? (optional)'),
    tell('links', 'Any other pages to link? (optional)', { long: true, hint: 'Paste links, one per line: Facebook, TikTok, YouTube…' }),
    field('email', 'Contact email? (optional)', { check: v => !v || /^[^@ ]+@[^@ ]+\.[^@ ]+$/.test(v), error: 'Check the email, or clear it.' }),
    tell('extra', 'What else should your website have?', { long: true, hint: 'For example: big photos, a playful style' }),
    tell('festive', 'Do you want a festival banner you can change any time from your dashboard?', { choice: true, skip: false, check: v => !!v, error: 'Tap yes or no.', options: [['yes', 'Yes, add it'], ['no', 'No thanks']] })
  ]
  const panel = view === 'build' && busy && <BuildPanel log={log} busy={busy} times={times} />
  const side = <Side db={db} session={session} google={google} drafts={drafts} current={id} onOpen={openDraft} onNew={fresh} onDelete={x => { const list = stored().filter(d => d.id !== x); localStorage.setItem(key, JSON.stringify(list)); setDrafts(list); if (x === id) fresh() }} />
  const page = body => <div className="app">{side}<div className="content">{body}</div>{panel}</div>
  if (session === undefined || (session && !ready)) return null
  if (view === 'build' && !busy && !msg && ai) return page(<Survey key={id} at={step} onStep={setStep} steps={steps} onDone={finish} />)
  if (view === 'build') return page(<main className="survey">
    {notes.length > 0 && <div className="notices" role="status">{notes.map(k => <p key={k}>{NOTES[k]}<button className="plain" aria-label="Close" onClick={() => setNotes(n => n.filter(x => x !== k))}>✕</button></p>)}</div>}
    <h2>{busy ? 'KadeLink agents are working' : 'Build paused'}</h2>
    {busy ? <Building /> : <p>Your details are saved. Press Try again when you are ready.</p>}
    {busy && ai && <div className="thumbs">{[...logo, ...shots].map((f, i) => <Thumb key={i} src={f} logo={logo.includes(f)} color={logoBg} busy={!sent.includes(f)} />)}</div>}
    {!busy && msg && <button autoFocus onClick={ai ? finish : read} disabled={!ai && !(idea.trim() || photo)}>Try again</button>} {!busy && <button className="plain" onClick={() => go('edit')}>Back</button>}</main>)
  return page(<Home idea={idea} onIdea={t => { setIdea(t); sessionStorage.setItem('idea', t) }} photo={photo} setPhoto={setPhoto} attach={attach} read={read} session={session} google={google} busy={busy} />)
}

function Mfa({ onDone }) {
  const [sent, setSent] = useState(false), [code, setCode] = useState(''), [msg, setMsg] = useState('Checking…'), [busy, setBusy] = useState(false)
  const [want, setWant] = useState(false), [token, setToken] = useState(''), [round, setRound] = useState(0)
  const mark = async () => `kade-code-${(await db.auth.getSession()).data.session.user.id}`
  async function send() {
    setBusy(true); setMsg('Sending your code…')
    try {
      const { data } = await db.auth.getSession()
      const r = await fetch('/api/code', { method: 'POST', headers: { Authorization: `Bearer ${data.session.access_token}` }, body: JSON.stringify({ token }) })
      const d = await r.json().catch(() => ({}))
      if (r.status === 429) limit('Code limit reached', d.reset)
      else if (!r.ok) d.error === 'check' ? say('Security check failed', 'Please try again.') : oops(d.error || r.status)
      if (r.ok) localStorage.setItem(await mark(), Date.now())
      setSent(x => x || r.ok || r.status === 429); setMsg(r.ok ? `Code sent to ${d.email}. Check spam too.` : r.status === 429 ? 'Use your latest code.' : 'No code was sent.')
    } catch (e) { oops(e); setMsg('No code was sent.') }
    setBusy(false); setToken(''); setRound(n => n + 1)
  }
  const once = useRef()
  useEffect(() => { if (once.current) return; once.current = true; verified().then(async v => {
    if (v) return onDone()
    if (v === null) return setMsg('Could not check your sign-in. Refresh the page to try again.')
    // a refresh must not email a second code
    if (Date.now() - localStorage.getItem(await mark()) < 600000) { setSent(true); return setMsg('Enter the code we emailed you.') }
    setWant(true); setMsg(CHECK ? 'Quick security check, then we email your code.' : '')
  }) }, [])
  useEffect(() => { if (want && (!CHECK || token)) { setWant(false); send() } }, [want, token])
  async function verify() {
    const { data, error } = await db.rpc('check_code', { p_code: code.trim() })
    if (data) return onDone()
    error ? oops(error) : say('That code did not work', 'Check it, or send a new one.')
  }
  return <main className="board"><h1>Check your email</h1>
    {sent && <div data-enter><input autoFocus aria-label="6-digit code" autoComplete="one-time-code" inputMode="numeric" maxLength="6" value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} /><button data-go onClick={verify}>Verify</button></div>}
    <p>{msg}</p><Turnstile key={round} onToken={setToken} />
    <button className="plain" disabled={busy || want} onClick={() => setWant(true)}>Send a new code</button></main>
}

function App() {
  const session = useSession(), path = location.pathname, m = path.match(/^\/s\/([a-z0-9-]+)/)
  const [ok, setOk] = useState(), uid = session?.user.id, shopPage = m && !path.includes('/dashboard')
  useEffect(() => { if (uid && !shopPage) verified().then(v => setOk(!!v)) }, [uid])
  if (uid && !shopPage) { if (ok === undefined) return null; if (!ok) return <Mfa onDone={() => setOk(true)} /> }
  if (m && path.includes('/dashboard')) return session === undefined ? null : session ? <Dashboard db={db} session={session} slug={m[1]} Mfa={Mfa} /> : <main className="board"><h1>Owner sign in</h1><button onClick={google}>Sign in with Google</button></main>
  if (m) return <Shop db={db} slug={m[1]} />
  if (!['/', '/build', '/index.html'].includes(path)) return <Oops kind="lost" />
  return <Create session={session} />
}
createRoot(document.getElementById('root')).render(<Guard><App /></Guard>)
