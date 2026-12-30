import { useState } from 'react'
import { group } from './Menu.jsx'
import { search } from './search.js'
import { Pick, Thumb } from './Upload.jsx'
import Hold from './Hold.jsx'

// products shown like the shop menu; tap one to edit it
export default function Stock({ shop, sending, patch, swap, remove }) {
  const [find, setFind] = useState(''), [cat, setCat] = useState(''), [open, setOpen] = useState()
  const all = group(shop.items, 'en', shop.design?.cats), chips = [...new Set(all.map(g => g.cat).filter(Boolean))]
  const shown = search(all.filter(g => !cat || g.cat === cat), find)
  const g = all.find(a => a.key === open)
  const close = () => { document.activeElement?.blur(); setOpen() }
  return <>
    <input type="search" aria-label="Search products" placeholder="Search products" value={find} onChange={e => setFind(e.target.value)} />
    {chips.length > 1 && <div>{['', ...chips].map(c => <button key={c} className="plain" aria-pressed={cat === c} onClick={() => setCat(c)}>{c || 'All'}</button>)}</div>}
    {!shown.length && <p>{shop.items.length ? 'Nothing matches. Try another word.' : 'No products yet.'}</p>}
    <div className="stock">{shown.map(a => {
      const out = a.v.filter(x => !x.available).length
      return <button key={a.key} className="plain tile" onClick={() => setOpen(a.key)}>
        <span className="pic">{a.image ? <img src={a.image} alt="" loading="lazy" /> : a.name[0]}</span>
        <b>{a.name}</b><span>{a.v.length > 1 ? 'From ' : ''}Rs. {a.v[0].price}</span>
        {out > 0 && <em>{out === a.v.length ? 'Sold out' : `${out} of ${a.v.length} sold out`}</em>}</button>
    })}</div>
    {g && <div className="edit" onClick={e => e.target === e.currentTarget && close()} onKeyDown={e => e.key === 'Escape' && close()}>
      <div role="dialog" aria-modal="true" aria-label={g.name}>
        <button className="plain" autoFocus onClick={close}>✕ Close</button>
        {g.v.map(x => <fieldset key={x.id}><b>{x.en}</b>
          <label className="f">Price Rs.<input type="number" min="0" defaultValue={x.price} onBlur={e => e.target.value !== '' && +e.target.value !== +x.price && patch(x.id, { price: e.target.value })} /></label>
          <label className="switch"><input type="checkbox" role="switch" checked={!x.available} onChange={e => patch(x.id, { available: !e.target.checked })} />Sold out</label>
          <div className="pickrow">{(sending[x.id] || x.image) && <Thumb src={sending[x.id] || x.image} busy={!!sending[x.id]} alt={x.en} />}
            {!sending[x.id] && <Pick onFiles={l => swap(x.id, l[0])}>{x.image ? 'Change photo' : 'Add photo'}</Pick>}</div>
          <Hold onDone={() => remove(x.id)}>Delete</Hold></fieldset>)}
      </div></div>}
  </>
}
