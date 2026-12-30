import { useEffect, useState } from 'react'
import Hold from './Hold.jsx'
export const STYLES = ['board', 'paper', 'night', 'tiles'], THEMES = ['sunset', 'ocean', 'leaf', 'berry']

export function Side({ db, session, google, drafts, current, onOpen, onNew, onDelete, progress }) {
  const [menu, setMenu] = useState(), [gone, setGone] = useState([]), [q, setQ] = useState(''), [shops, setShops] = useState([]), [open, setOpen] = useState(false)
  const uid = session?.user.id
  useEffect(() => { if (uid) db.from('shops').select('name,slug').eq('owner', uid).then(({ data }) => setShops(data || [])) }, [uid, current])
  const match = x => (x || '').toLowerCase().includes(q.toLowerCase())
  const who = session?.user.user_metadata?.full_name || session?.user.email
  const at = (e, items) => { e.preventDefault(); setMenu({ x: Math.min(e.clientX, innerWidth - 260), y: Math.min(e.clientY, innerHeight - 380), items }) }
  const draftMenu = d => [['Open', () => onOpen(d)], ['Delete', () => onDelete(d.id), true]]
  const copy = path => navigator.clipboard.writeText(location.origin + path).then(() => alert('Link copied.'))
  const shopMenu = s => [['Dashboard', () => location.href = `/s/${s.slug}/dashboard`], ['View site', () => open_(`/s/${s.slug}`)],
    ['Copy page link', () => copy(`/s/${s.slug}`)], ['Copy dashboard link', () => copy(`/s/${s.slug}/dashboard`)], ['Copy products page link', () => copy(`/s/${s.slug}/menu`)],
    ['Show QR code and share', () => location.href = `/s/${s.slug}/dashboard/share`], ['Edit design', () => location.href = `/s/${s.slug}/dashboard/design`],
    ['Delete shop', async () => { const { data } = await db.from('shops').delete().eq('slug', s.slug).select()
      data?.length ? setGone(g => [...g, s.slug]) : alert('Could not delete. Open its dashboard, enter your code, then try again.') }, true]]
  const open_ = url => window.open(url, '_blank', 'noopener')
  return <>{menu && <div className="shade" onClick={() => setMenu()}><div className="ctx" role="menu" style={{ left: menu.x, top: menu.y }}>{menu.items.map(([l, f, risky]) => risky ? [<hr key="hr" />, <Hold role="menuitem" key={l} onDone={() => { setMenu(); f() }}>{l}</Hold>] : <button role="menuitem" key={l} className={/^(Copy page|Show QR)/.test(l) ? 'plain sep' : 'plain'} onClick={f}>{l}</button>)}</div></div>}<button className="plain burger" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "✕ Close" : "☰ My shops"}</button>
    <aside className={open ? 'side open' : 'side'}>
      <b>KadeLink</b>
      <button className="plain" onClick={onNew}>＋ New shop</button>
      <input type="search" placeholder="Search" aria-label="Search history" value={q} onChange={e => setQ(e.target.value)} />
      {progress}
      <div className="history">
        <small>History</small>
        {drafts.filter(d => match(d.title)).map(d => <div className="entry" key={d.id} onContextMenu={e => at(e, draftMenu(d))}><button className="plain" aria-current={d.id === current} onClick={() => { setOpen(false); onOpen(d) }}>{d.title}</button><button className="plain" aria-label="Options" onClick={e => at(e, draftMenu(d))}>⋯</button></div>)}
        {!drafts.length && <p>Your builds appear here.</p>}
        <small>Published shops</small>
        {shops.filter(s => match(s.name) && !gone.includes(s.slug)).map(s => <div className="entry" key={s.slug} onContextMenu={e => at(e, shopMenu(s))}><a href={`/s/${s.slug}/dashboard`}>{s.name}</a><button className="plain" aria-label="Options" onClick={e => at(e, shopMenu(s))}>⋯</button></div>)}
      </div>
      {session ? <div className="acc"><i>{who[0].toUpperCase()}</i><span>{who}</span><button className="plain" onClick={() => db.auth.signOut({ scope: 'local' }).then(() => location.reload())}>Sign out</button></div>
        : <button onClick={google}>Sign in with Google</button>}
    </aside></>
}

const EXAMPLES = [['Bakery', 'Bakery in Jaffna. Open 6am to 8pm. Customers order ahead on WhatsApp.'], ['School canteen', 'School canteen. Students order before the interval.'], ['Tailor', 'Tailor shop in Kandy. Customers ask for quotes and book fittings.'], ['Tuition stationery', 'Stationery stall next to a tuition class. Open in the evenings.']]
const HOW = [['1. Tell us', 'Type a few lines or add a photo of your shop.'], ['2. Agents build', 'One agent reads your details. Another writes your page and picks its look.'], ['3. Take orders', 'Print the QR code. Orders reach WhatsApp and your dashboard.']]
const GET = [['Three languages', 'Your shop page in English, Sinhala and Tamil.'], ['WhatsApp ordering', 'Customers pick products, add their name and send.'], ['Owner dashboard', 'Order status, prices, sold-out items and shop video.'], ['Fake order check', 'Paste a message to compare its number and total.'], ['Safe prices', 'Totals are calculated in the database.'], ['Four styles', 'Board, paper, night and tiles, in four colours.']]
const FAQ = [['Do I need to know coding?', 'No. Describe your shop and answer a few questions.'], ['How do customers pay?', 'They pay the shop directly. KadeLink takes no payments.'], ['Can I change prices later?', 'Yes, from your dashboard.'], ['What if the AI reads a price wrong?', 'You can change any price from your dashboard.']]

export function Landing({ onExample }) {
  const cards = list => <div className="grid">{list.map(([h, p]) => <article key={h}><h3>{h}</h3><p>{p}</p></article>)}</div>
  return <div className="landing">
    <h2>Start from an example</h2><div className="grid">{EXAMPLES.map(([h, p]) => <button key={h} className="plain card" onClick={() => onExample(p)}><b>{h}</b><span>{p}</span></button>)}</div>
    <h2>How it works</h2>{cards(HOW)}
    <h2>What every shop gets</h2>{cards(GET)}
    <h2>Questions</h2>{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
    <footer>KadeLink · Made for Sri Lankan shops, school canteens and student stalls.</footer>
  </div>
}
