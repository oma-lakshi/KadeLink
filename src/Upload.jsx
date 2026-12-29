import { useEffect, useState } from 'react'

// data: URLs, because the site's security policy blocks blob: images
export const preview = file => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(file) })

export const Logo = ({ src, alt = '', color }) => <span className="dot" style={/^#[0-9a-f]{6}$/i.test(color || '') ? { background: color } : undefined}><img src={src} alt={alt} /></span>

// a white or very pale see-through logo would vanish on a white circle
export async function isPale(file) {
  const c = Object.assign(document.createElement('canvas'), { width: 40, height: 40 }), x = c.getContext('2d')
  x.drawImage(await createImageBitmap(file), 0, 0, 40, 40)
  const p = x.getImageData(0, 0, 40, 40).data
  let solid = 0, light = 0
  for (let i = 0; i < p.length; i += 4) if (p[i + 3] > 128) { solid++; light += .2126 * p[i] + .7152 * p[i + 1] + .0722 * p[i + 2] }
  return solid > 0 && solid < 1440 && light / solid > 215
}

const COLOURS = [['#ffffff', 'White'], ['#14102a', 'Navy'], ['#111111', 'Black'], ['#f2c230', 'Yellow'], ['#c7361f', 'Red'], ['#166534', 'Green'], ['#1d4ed8', 'Blue']]

// the logo as the shop page draws it (same classes as the real top bar and footer), with a circle colour picker
export function LogoLook({ src, name, color, onColor }) {
  const [url, setUrl] = useState('')
  useEffect(() => { let on = true; if (typeof src === 'string') setUrl(src); else preview(src).then(u => on && setUrl(u)); return () => { on = false } }, [src])
  const now = color || '#ffffff', title = name || 'Your shop'
  if (!url) return null
  return <div className="look-logo">
    <div className="mock">
      <small>Top of your shop page</small>
      <div className="gnav"><span className="id"><Logo src={url} color={now} />{title}</span><span>EN&ensp;සිං&ensp;த</span></div>
      <small>Bottom of your shop page</small>
      <div className="end"><Logo src={url} color={now} alt="Your logo" /><p><b>{title}</b></p></div>
    </div>
    <div className="swatches" role="group" aria-label="Circle colour">
      <b>Circle colour</b>
      {COLOURS.map(([c, l]) => <button type="button" key={c} className="plain sw" style={{ '--c': c }} aria-label={l} title={l} aria-pressed={now === c} onClick={() => onColor(c)} />)}
      <input type="color" aria-label="Any other colour" title="Any other colour" value={now} onChange={e => onColor(e.target.value)} />
    </div>
  </div>
}

export function Pick({ children, accept = 'image/jpeg,image/png,image/webp', multiple, disabled, onFiles }) {
  return <label className="cap"><i aria-hidden="true">＋</i>{children}
    <input type="file" accept={accept} multiple={multiple} disabled={disabled} onChange={e => { const list = [...e.target.files]; e.target.value = ''; if (list.length) onFiles(list) }} /></label>
}

// one preview: takes a File or a URL, and glows while busy
export function Thumb({ src, logo, color, busy, alt = 'Picture', onRemove }) {
  const [data, setData] = useState('')
  useEffect(() => { let on = true; if (typeof src !== 'string') preview(src).then(u => on && setData(u)); return () => { on = false } }, [src])
  const url = typeof src === 'string' ? src : data
  return <figure className="shot"><span className={`frame${logo ? ' round' : ''}${busy ? ' glow' : ''}`} aria-busy={busy || undefined}>
    {url && (logo ? <Logo src={url} alt={alt} color={color} /> : <img src={url} alt={alt} />)}</span>
    {onRemove && !busy && <button type="button" className="plain danger" onClick={onRemove}>Remove</button>}</figure>
}
