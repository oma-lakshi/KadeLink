import { useState } from 'react'
import { crop } from './crop.js'
import { Pick, Thumb } from './Upload.jsx'
// logos stay PNG so their see-through parts don't turn black
export async function uploadPhoto(db, uid, file, logo) {
  const img = await createImageBitmap(file), k = Math.min(1, (logo ? 600 : 1600) / Math.max(img.width, img.height))
  const c = Object.assign(document.createElement('canvas'), { width: img.width * k, height: img.height * k })
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
  const type = logo ? 'image/png' : 'image/jpeg'
  const blob = await new Promise(ok => c.toBlob(ok, type, 0.85)), path = `${uid}/${crypto.randomUUID()}.${logo ? 'png' : 'jpg'}`
  const { error } = await db.storage.from('photos').upload(path, blob, { contentType: type }); if (error) throw error
  return db.storage.from('photos').getPublicUrl(path).data.publicUrl
}
export default function Products({ db, uid, shop, save, setMsg }) {
  const blank = { en: '', si: '', ta: '', price: '' }, [p, setP] = useState(blank), [file, setFile] = useState(), [busy, setBusy] = useState(false)
  async function add() {
    if (!p.en.trim() || p.price === '' || +p.price < 0) return setMsg('Add a name and a price.')
    setBusy(true); let image = null
    if (file) try { image = await uploadPhoto(db, uid, file) } catch { setBusy(false); return setMsg('Could not upload that photo.') }
    await save(db.from('items').insert({ ...p, shop_id: shop.id, image })); setP(blank); setFile(); setBusy(false)
  }
  return <fieldset className="row" data-enter key={shop.items.length}>
    {[['en', 'Product name'], ['si', 'Sinhala (optional)'], ['ta', 'Tamil (optional)'], ['price', 'Price Rs.']].map(([k, l]) => <input key={k} aria-label={l} placeholder={l} type={k === 'price' ? 'number' : 'text'} maxLength="80" value={p[k]} onChange={e => setP({ ...p, [k]: e.target.value })} />)}
    <div className="pickrow">{file && <Thumb src={file} busy={busy} onRemove={() => setFile()} />}<Pick disabled={busy} onFiles={async l => { try { const f = await crop(l[0], 4 / 3); if (f) setFile(f) } catch { setMsg('Could not open that photo.') } }}>{file ? 'Change photo' : 'Add photo'}</Pick></div>
    <button data-go onClick={add} disabled={busy}>Add product</button></fieldset>
}
