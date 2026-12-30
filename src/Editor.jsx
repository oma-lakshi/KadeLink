import { useState } from 'react'
import { ShopView, SECTIONS } from './Site.jsx'
import { crop } from './crop.js'
import Hold from './Hold.jsx'
import { uploadPhoto } from './Products.jsx'
import { LogoLook, Pick, Thumb, preview } from './Upload.jsx'
const TEXT = [['story', 'How it all began (shown at the end)'], ['title', 'Shop name shown on the page'], ['tagline', 'Big headline'], ['button', 'Button text'], ['menuTitle', 'Menu heading'], ['aboutTitle', 'About heading'], ['about', 'About text'], ['contactTitle', 'Contact heading']]
export default function Editor({ db, uid, shop, save, setMsg }) {
  const [d, setD] = useState(shop.design || {}), [drag, setDrag] = useState()
  const order = [...new Set([...(d.order || []), ...SECTIONS])]
  const set = (k, v) => setD(x => ({ ...x, [k]: v }))
  const move = (from, to) => { if (!from || to < 0 || to >= order.length) return; const o = order.filter(k => k !== from); o.splice(to, 0, from); set('order', o) }
  const store = v => save(db.from('shops').update({ design: v }).eq('id', shop.id))
  const [pending, setPending] = useState({})
  const fest = d.festive || {}, setFest = x => setD(o => ({ ...o, festive: { ...o.festive, ...x } }))
  // show the picked picture straight away, glowing until the upload finishes
  async function send(k, file, done, note) {
    try {
      const logo = k === 'logo'
      file = await crop(file, { logo: 1, hero: 16 / 9, aboutImage: 1, banner: 5 / 2 }[k], { logo, round: logo }); if (!file) return
      setMsg('Uploading…')
      const local = await preview(file); setPending(p => ({ ...p, [k]: local }))
      done(await uploadPhoto(db, uid, file, k === 'logo')); setMsg(note)
    } catch { setMsg('Could not upload that photo.') }
    setPending(p => ({ ...p, [k]: undefined }))
  }
  const slot = (k, url, add, done, remove, note) => <div className="pickrow">
    {(pending[k] || url) && <Thumb src={pending[k] || url} logo={k === 'logo'} color={d.logoBg} busy={!!pending[k]} onRemove={remove} />}
    {!pending[k] && !(k === 'logo' && url) && <Pick onFiles={l => send(k, l[0], done, note)}>{url ? 'Change picture' : add}</Pick>}</div>
  return <>
    <h2>Festival banner</h2>
    <label><input type="checkbox" checked={!!fest.on} onChange={e => setFest({ on: e.target.checked })} /> Show the banner on my home page</label>
    <label className="f">Banner message<input maxLength="90" value={fest.text || ''} onChange={e => setFest({ text: e.target.value })} /></label>
    <div className="f">Banner picture{slot('banner', fest.image, 'Add banner', image => setFest({ image, on: true }), () => setFest({ image: undefined }), 'Banner picture added. Press Save changes.')}</div>
    <button onClick={() => store(d)}>Save changes</button>
    <h2>Photos and text</h2>
    {[['logo', 'Shop logo', 'Add logo'], ['hero', 'Top photo', 'Add top photo'], ['aboutImage', 'About photo', 'Add about photo']].map(([k, l, add]) => <div className="f" key={k}>{l}
      {slot(k, d[k], add, url => set(k, url), () => set(k, undefined), 'Photo added. Press Save changes.')}
      {k === 'logo' && d.logo && !pending.logo && <><LogoLook src={d.logo} name={d.title || shop.name} color={d.logoBg} onColor={c => set('logoBg', c)} />
        {d.logo.endsWith('.jpg') && <small>Black box around your logo? Remove it and add the original file again.</small>}</>}</div>)}
    {TEXT.map(([k, l]) => <label className="f" key={k}>{l}<input maxLength={k === 'about' ? 500 : 90} value={d[k] || ''} onChange={e => set(k, e.target.value)} /></label>)}
    <h2>Section order</h2><small>Drag a row, or use the arrows on a phone.</small>
    {order.map((k, i) => <div className="sec" key={k} draggable onDragStart={e => { e.dataTransfer.setData('text', k); setDrag(k) }} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); move(drag, i) }}>
      <b>{k}</b><span><button className="plain" aria-label={`${k} up`} onClick={() => move(k, i - 1)}>↑</button><button className="plain" aria-label={`${k} down`} onClick={() => move(k, i + 1)}>↓</button></span></div>)}
    <button onClick={() => store(d)}>Save changes</button>{' '}
    <Hold onDone={() => { const keep = { logo: d.logo, logoBg: d.logoBg, gallery: d.gallery, festive: d.festive }; setD(keep); store(keep) }}>Reset text and photos</Hold>
    <h2>Preview</h2><ShopView db={db} shop={shop} design={d} preview />
  </>
}
