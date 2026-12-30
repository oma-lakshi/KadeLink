import { useEffect, useState } from 'react'

import QRCode from 'qrcode'
import Oops from './Oops.jsx'
import { toast, oops } from './notices.js'
import Products from './Products.jsx'
import Editor from './Editor.jsx'
import Hold from './Hold.jsx'
import { uploadPhoto } from './Products.jsx'
import { Pick, Thumb, preview } from './Upload.jsx'
import { download } from './export.js'
const STATUS = ['new', 'confirmed', 'shipped', 'completed', 'cancelled']
const ref = o => o.id.slice(0, 4).toUpperCase()

export default function Dashboard({ db, session, slug, Mfa }) {
  const [ok, setOk] = useState(false), [shop, setShop] = useState(), [orders, setOrders] = useState([])
  const setMsg = t => t && toast(t)
  const read = () => location.pathname.split('/dashboard/')[1] || ''
  const [tab, setPage] = useState(read), setTab = v => { history.pushState({}, '', `/s/${slug}/dashboard${v && '/' + v}`); setPage(v); setMsg(''); scrollTo(0, 0) }
  useEffect(() => { const back = () => setPage(read()); addEventListener('popstate', back); return () => removeEventListener('popstate', back) }, [])
  const [sending, setSending] = useState({})
  const [filter, setFilter] = useState('all'), [paste, setPaste] = useState('')
  const load = async () => {
    const { data, error } = await db.from('shops').select('*, items(*)').eq('slug', slug).eq('owner', session.user.id).maybeSingle()
    if (error) { oops(error.message || 'network'); return setShop(s => s ?? false) }
    setShop(data); if (!data) return
    const o = await db.from('orders').select('*').eq('shop_id', data.id).order('created_at', { ascending: false }).limit(100)
    setOrders(o.data || [])
  }
  useEffect(() => { if (ok) { load(); const t = setInterval(load, 15000); return () => clearInterval(t) } }, [ok])
  // sign out after 30 idle minutes, counting activity in every tab
  useEffect(() => {
    const touch = () => { try { localStorage.setItem('kade-active', Date.now()) } catch {} }
    const check = () => { if (Date.now() - localStorage.getItem('kade-active') > 30 * 60000) db.auth.signOut({ scope: 'local' }).then(() => location.reload()) }
    const ev = ['pointerdown', 'keydown', 'scroll']; touch(); ev.forEach(e => addEventListener(e, touch)); const t = setInterval(check, 60000)
    return () => { clearInterval(t); ev.forEach(e => removeEventListener(e, touch)) } }, [])
  const [qr, setQr] = useState('')
  useEffect(() => { QRCode.toDataURL(`${location.origin}/s/${slug}`, { width: 1200, margin: 4 }).then(setQr) }, [slug])
  if (!ok) return <Mfa onDone={() => setOk(true)} />
  if (shop === undefined) return <main className="board">Loading…</main>
  if (!shop) return <Oops kind={shop === false ? 'net' : 'denied'} />

  const save = async q => { const { error } = await q; setMsg(error ? 'Could not save. Try again.' : 'Saved.'); load() }
  const patch = (t, id, v) => save(db.from(t).update(v).eq('id', id))
  const chips = (list, on, pick) => <div>{list.map(v => <button key={v} className="plain" aria-pressed={on === v} data-cancel={v === 'cancelled' || undefined} onClick={() => pick(v)}>{v}</button>)}</div>
  const found = orders.find(o => paste.toUpperCase().includes('#' + ref(o)))
  async function upload([f]) {
    if (f.size > 15e6) return setMsg('Use a video under 15 MB.')
    setMsg('Uploading…')
    const path = `${session.user.id}/${shop.id}-${Date.now()}.${f.type === 'video/webm' ? 'webm' : 'mp4'}`
    const { error } = await db.storage.from('videos').upload(path, f)
    if (error) return setMsg('Could not upload that video.')
    patch('shops', shop.id, { video: db.storage.from('videos').getPublicUrl(path).data.publicUrl })
  }
  async function swap(id, f) {
    try {
      const local = await preview(f); setSending(s => ({ ...s, [id]: local }))
      await patch('items', id, { image: await uploadPhoto(db, session.user.id, f) })
    } catch { setMsg('Could not upload that photo.') }
    setSending(s => ({ ...s, [id]: undefined }))
  }
  const PAGES = [['orders', '🧾', 'Orders', `${orders.filter(o => o.status === 'new').length} new`], ['products', '➕', 'Add products', `${shop.items.length} on your shop`], ['design', '🎨', 'Design', 'Banner, photos and text'], ['settings', '⚙️', 'Settings', 'Name, WhatsApp, hours'], ['share', '📣', 'Share', 'Link and QR code']]
  return <main className={`dash d-${tab || 'home'}`}>
    <header>{tab ? <button onClick={() => setTab('')}>← Dashboard</button> : <small>Your shop</small>}<h1>{PAGES.find(p => p[0] === tab)?.[2] || shop.name}</h1><a href={`/s/${slug}`}>Open shop page ↗</a></header>
    {!tab && <><nav>{PAGES.map(([k, icon, name, note]) => <button key={k} className={`d-${k}`} onClick={() => setTab(k)}><span>{icon}</span><b>{name}</b><small>{note}</small></button>)}</nav>
      <button className="plain" onClick={() => db.auth.signOut({ scope: 'local' }).then(() => location.reload())}>Sign out</button></>}
    {tab === 'share' && <><p>{location.origin}/s/{slug}</p><button onClick={() => navigator.clipboard.writeText(`${location.origin}/s/${slug}`).then(() => setMsg('Link copied.'))}>Copy link</button> <button className="plain" onClick={() => download(shop)}>Download website files</button>
      {qr && <p><a href={qr} download={`${slug}-qr.png`}><img src={qr} alt="QR code for your shop" width="200" /></a><br /><a className="button" href={qr} download={`${slug}-qr.png`}>Download QR code</a></p>}</>}
    {tab === 'orders' && <>
      <textarea rows="3" aria-label="Check a WhatsApp order" placeholder="Paste a WhatsApp order to check it" value={paste} onChange={e => setPaste(e.target.value)} />
      {paste && <p><b>{!found ? 'Not found. Do not trust this message.' : paste.includes(`Total Rs. ${+found.total}`) ? 'Order number and total match.' : `Total does not match. Saved total: Rs. ${found.total}.`}</b></p>}
      {chips(['all', ...STATUS], filter, setFilter)}
      {orders.filter(o => filter === 'all' || o.status === filter).map(o => <fieldset key={o.id}><b>#{ref(o)} {o.customer}</b>, Rs. {o.total}
        <p>{o.lines.map(l => `${l.qty} x ${l.name}`).join(', ')}<br />{new Date(o.created_at).toLocaleString()}{o.note && <><br />{o.note}</>}
          {o.phone && <><br /><a href={`https://wa.me/${o.phone.replace(/\D/g, '').replace(/^0/, '94')}`}>{o.phone}</a></>}</p>
        {chips(STATUS, o.status, status => patch('orders', o.id, { status }))}</fieldset>)}
      {!orders.length && <p>No orders yet.</p>}</>}
    {tab === 'products' && <><h2>Add a new product</h2><Products db={db} uid={session.user.id} shop={shop} save={save} setMsg={setMsg} /><h2>Your products</h2>{shop.items.map(x => <fieldset key={x.id}>{x.en}
      <input type="number" aria-label={`price of ${x.en}`} defaultValue={x.price} onBlur={e => +e.target.value !== +x.price && patch('items', x.id, { price: e.target.value })} />
      <button className="plain" onClick={() => patch('items', x.id, { available: !x.available })}>{x.available ? 'Mark sold out' : 'Back in stock'}</button>
      <Hold onDone={() => save(db.from('items').delete().eq('id', x.id))}>Delete</Hold>
      <div className="pickrow">{(sending[x.id] || x.image) && <Thumb src={sending[x.id] || x.image} busy={!!sending[x.id]} alt={x.en} />}
        {!sending[x.id] && <Pick onFiles={l => swap(x.id, l[0])}>{x.image ? 'Change photo' : 'Add photo'}</Pick>}</div></fieldset>)}</>}
    {tab === 'design' && <Editor db={db} uid={session.user.id} shop={shop} save={save} setMsg={setMsg} />}
    {tab === 'settings' && <>
      {['name', 'whatsapp', 'email', 'hours', 'address'].map(k => <label className="f" key={k}>{k}<input defaultValue={shop[k] || ''} onBlur={e => e.target.value !== (shop[k] || '') && patch('shops', shop.id, { [k]: e.target.value })} /></label>)}
      <div className="pickrow"><Pick accept="video/mp4,video/webm" onFiles={upload}>Add shop video</Pick></div></>}
  </main>
}
