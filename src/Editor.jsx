import { useState } from 'react'
import { ShopView, SECTIONS } from './Site.jsx'
import Hold from './Hold.jsx'
import { uploadPhoto } from './Products.jsx'
const TEXT = [['story', 'How it all began (shown at the end)'], ['title', 'Shop name shown on the page'], ['tagline', 'Big headline'], ['button', 'Button text'], ['menuTitle', 'Menu heading'], ['aboutTitle', 'About heading'], ['about', 'About text'], ['contactTitle', 'Contact heading']]
export default function Editor({ db, uid, shop, save, setMsg }) {
  const [d, setD] = useState(shop.design || {}), [drag, setDrag] = useState()
  const order = [...new Set([...(d.order || []), ...SECTIONS])]
  const set = (k, v) => setD(x => ({ ...x, [k]: v }))
  const move = (from, to) => { if (!from || to < 0 || to >= order.length) return; const o = order.filter(k => k !== from); o.splice(to, 0, from); set('order', o) }
  const store = v => save(db.from('shops').update({ design: v }).eq('id', shop.id))
  const photo = k => async e => { const f = e.target.files[0]; if (!f) return; setMsg('Uploading…'); try { set(k, await uploadPhoto(db, uid, f)); setMsg('Photo added. Press Save changes.') } catch { setMsg('Could not upload that photo.') } }
  const fest = d.festive || {}, setFest = x => set('festive', { ...fest, ...x })
  const banner = async e => { const f = e.target.files[0]; if (!f) return; setMsg('Uploading…'); try { setFest({ image: await uploadPhoto(db, uid, f), on: true }); setMsg('Banner picture added. Press Save changes.') } catch { setMsg('Could not upload that photo.') } }
  return <>
    <h2>Festival banner</h2>
    <label><input type="checkbox" checked={!!fest.on} onChange={e => setFest({ on: e.target.checked })} /> Show the banner on my home page</label>
    <label className="f">Banner message<input maxLength="90" value={fest.text || ''} onChange={e => setFest({ text: e.target.value })} /></label>
    <label className="f">Banner picture<input type="file" accept="image/*" onChange={banner} />{fest.image && <button className="plain danger" onClick={() => setFest({ image: undefined })}>Remove</button>}</label>
    <button onClick={() => store(d)}>Save changes</button>
    <h2>Photos and text</h2>
    {[['logo', 'Shop logo'], ['hero', 'Top photo'], ['aboutImage', 'About photo']].map(([k, l]) => <label className="f" key={k}>{l}<input type="file" accept="image/*" onChange={photo(k)} />
      {d[k] && <button className="plain danger" onClick={() => set(k, undefined)}>Remove</button>}</label>)}
    {TEXT.map(([k, l]) => <label className="f" key={k}>{l}<input maxLength={k === 'about' ? 500 : 90} value={d[k] || ''} onChange={e => set(k, e.target.value)} /></label>)}
    <h2>Section order</h2><small>Drag a row, or use the arrows on a phone.</small>
    {order.map((k, i) => <div className="sec" key={k} draggable onDragStart={e => { e.dataTransfer.setData('text', k); setDrag(k) }} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); move(drag, i) }}>
      <b>{k}</b><span><button className="plain" aria-label={`${k} up`} onClick={() => move(k, i - 1)}>↑</button><button className="plain" aria-label={`${k} down`} onClick={() => move(k, i + 1)}>↓</button></span></div>)}
    <button onClick={() => store(d)}>Save changes</button>{' '}
    <Hold onDone={() => { const keep = { logo: d.logo, gallery: d.gallery, festive: d.festive }; setD(keep); store(keep) }}>Reset text and photos</Hold>
    <h2>Preview</h2><ShopView db={db} shop={shop} design={d} preview />
  </>
}
