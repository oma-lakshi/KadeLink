import { useState } from 'react'
export async function uploadPhoto(db, uid, file) {
  const img = await createImageBitmap(file), k = Math.min(1, 1600 / Math.max(img.width, img.height))
  const c = Object.assign(document.createElement('canvas'), { width: img.width * k, height: img.height * k })
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
  const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.85)), path = `${uid}/${crypto.randomUUID()}.jpg`
  const { error } = await db.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg' }); if (error) throw error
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
    <input type="file" aria-label="Photo" accept="image/jpeg,image/png,image/webp" onChange={e => setFile(e.target.files[0])} />
    <button data-go onClick={add} disabled={busy}>Add product</button></fieldset>
}
