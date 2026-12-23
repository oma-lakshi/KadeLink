import { useEffect, useState } from 'react'

import QRCode from 'qrcode'
import Products from './Products.jsx'
import Editor from './Editor.jsx'
import { uploadPhoto } from './Products.jsx'
import { download } from './export.js'
const STATUS = ['new', 'confirmed', 'shipped', 'completed', 'cancelled']
const ref = o => o.id.slice(0, 4).toUpperCase()

export default function Dashboard({ db, session, slug, Mfa }) {
  const [ok, setOk] = useState(false), [shop, setShop] = useState(), [orders, setOrders] = useState([])
  const [tab, setTab] = useState('orders'), [filter, setFilter] = useState('all'), [msg, setMsg] = useState(''), [paste, setPaste] = useState('')
  const load = async () => {
    const { data } = await db.from('shops').select('*, items(*)').eq('slug', slug).eq('owner', session.user.id).maybeSingle()
    setShop(data); if (!data) return
    const o = await db.from('orders').select('*').eq('shop_id', data.id).order('created_at', { ascending: false }).limit(100)
    setOrders(o.data || [])
  }
  useEffect(() => { if (ok) { load(); const t = setInterval(load, 15000); return () => clearInterval(t) } }, [ok])
  useEffect(() => { let t; const reset = () => { clearTimeout(t); t = setTimeout(() => db.auth.signOut().then(() => location.reload()), 30 * 60000) }
    const ev = ['pointerdown', 'keydown']; ev.forEach(e => addEventListener(e, reset)); reset()
    return () => { clearTimeout(t); ev.forEach(e => removeEventListener(e, reset)) } }, [])
  const [qr, setQr] = useState('')
  useEffect(() => { QRCode.toDataURL(`${location.origin}/s/${slug}`, { width: 480 }).then(setQr) }, [slug])
  if (!ok) return <Mfa onDone={() => setOk(true)} />
  if (shop === undefined) return <main className="board">Loading…</main>
  if (!shop) return <main className="board">This Google account does not own this shop.</main>

  const save = async q => { const { error } = await q; setMsg(error ? 'Could not save. Try again.' : 'Saved.'); load() }
  const patch = (t, id, v) => save(db.from(t).update(v).eq('id', id))
  const chips = (list, on, pick) => <div>{list.map(v => <button key={v} className="plain" aria-pressed={on === v} onClick={() => pick(v)}>{v}</button>)}</div>
  const found = orders.find(o => paste.toUpperCase().includes('#' + ref(o)))
  async function upload(e) {
    const f = e.target.files[0]; if (!f) return
    if (f.size > 15e6) return setMsg('Use a video under 15 MB.')
    setMsg('Uploading…')
    const path = `${session.user.id}/${shop.id}-${Date.now()}.${f.type === 'video/webm' ? 'webm' : 'mp4'}`
    const { error } = await db.storage.from('videos').upload(path, f)
    if (error) return setMsg(error.message)
    patch('shops', shop.id, { video: db.storage.from('videos').getPublicUrl(path).data.publicUrl })
  }
  return <main className="board"><h1>{shop.name}</h1>
    <p><a href={`/s/${slug}`}>Open shop page</a> <button className="plain" onClick={() => navigator.clipboard.writeText(`${location.origin}/s/${slug}`).then(() => setMsg('Link copied.'))}>Copy link</button> <button className="plain" onClick={() => download(shop)}>Download website files</button> <button className="plain" onClick={() => db.auth.signOut().then(() => location.reload())}>Sign out</button></p>
    <p><small>Your shop link: {location.origin}/s/{slug}</small></p>
    {qr && <p><a href={qr} download={`${slug}-qr.png`}><img src={qr} alt="QR code for your shop" width="160" /></a><small>Tap the code to download and print it.</small></p>}
    {!shop.items.length && <p><b>Your website is live. Now open “products” and add what you sell.</b></p>}
    {chips(['orders', 'products', 'design', 'settings'], tab, setTab)}
    <p role="status">{msg}</p>
    {tab === 'orders' && <>
      <textarea rows="3" aria-label="Check a WhatsApp order" placeholder="Paste a WhatsApp order to check it" value={paste} onChange={e => setPaste(e.target.value)} />
      {paste && <p><b>{!found ? 'Not found. Do not trust this message.' : paste.includes(`Total Rs. ${+found.total}`) ? 'Order number and total match.' : `Total does not match. Saved total: Rs. ${found.total}.`}</b></p>}
      {chips(['all', ...STATUS], filter, setFilter)}
      {orders.filter(o => filter === 'all' || o.status === filter).map(o => <fieldset key={o.id}><b>#{ref(o)} {o.customer}</b>, Rs. {o.total}
        <p>{o.lines.map(l => `${l.qty} x ${l.name}`).join(', ')}<br />{new Date(o.created_at).toLocaleString()}{o.note && <><br />{o.note}</>}
          {o.phone && <><br /><a href={`https://wa.me/${o.phone.replace(/\D/g, '').replace(/^0/, '94')}`}>{o.phone}</a></>}</p>
        {chips(STATUS, o.status, status => patch('orders', o.id, { status }))}</fieldset>)}
      {!orders.length && <p>No orders yet.</p>}</>}
    {tab === 'products' && <>{shop.items.map(x => <fieldset key={x.id}>{x.en}
      <input type="number" aria-label={`price of ${x.en}`} defaultValue={x.price} onBlur={e => +e.target.value !== +x.price && patch('items', x.id, { price: e.target.value })} />
      <button className="plain" onClick={() => patch('items', x.id, { available: !x.available })}>{x.available ? 'Mark sold out' : 'Back in stock'}</button>
      <button className="plain" onClick={() => confirm(`Delete ${x.en}?`) && save(db.from('items').delete().eq('id', x.id))}>Delete</button>
      <label className="plain">{x.image ? 'Change photo' : 'Add photo'}<input type="file" accept="image/*" hidden onChange={async e => { const f = e.target.files[0]; if (!f) return; try { patch('items', x.id, { image: await uploadPhoto(db, session.user.id, f) }) } catch { setMsg('Could not upload that photo.') } }} /></label>
      {x.image && <img src={x.image} alt="" width="90" />}</fieldset>)}
      <Products db={db} uid={session.user.id} shop={shop} save={save} setMsg={setMsg} /></>}
    {tab === 'design' && <Editor db={db} uid={session.user.id} shop={shop} save={save} setMsg={setMsg} />}
    {tab === 'settings' && <>
      {['name', 'whatsapp', 'email', 'hours', 'address'].map(k => <label className="f" key={k}>{k}<input defaultValue={shop[k] || ''} onBlur={e => e.target.value !== (shop[k] || '') && patch('shops', shop.id, { [k]: e.target.value })} /></label>)}
      <label className="button">Upload shop video<input type="file" accept="video/mp4,video/webm" onChange={upload} hidden /></label></>}
  </main>
}
