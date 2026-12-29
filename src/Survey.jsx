import { useEffect, useRef, useState } from 'react'
function Bucket({ level }) {
  const ref = useRef(), target = useRef(level); target.current = level
  useEffect(() => {
    const c = ref.current.getContext('2d'); let h = 0, id
    const shape = () => { c.beginPath(); c.moveTo(40, 70); c.lineTo(70, 270); c.quadraticCurveTo(150, 296, 230, 270); c.lineTo(260, 70); c.ellipse(150, 70, 110, 20, 0, 0, Math.PI) }
    const draw = t => {
      const d = target.current - h; h += d * .025
      c.clearRect(0, 0, 300, 300)
      c.lineWidth = 5; c.strokeStyle = '#6b7780'; c.beginPath(); c.ellipse(150, 75, 112, 68, 0, Math.PI, 0); c.stroke()
      const metal = c.createLinearGradient(40, 0, 260, 0); ['#7d8a93', '#eef3f6', '#aab6be', '#66727b'].forEach((x, i) => metal.addColorStop(i / 3, x))
      shape(); c.fillStyle = metal; c.globalAlpha = .45; c.fill(); c.globalAlpha = 1
      c.save(); shape(); c.clip()
      const y = 285 - h * 200, amp = 2 + Math.min(10, Math.abs(d) * 60)
      const water = c.createLinearGradient(0, y, 0, 290); water.addColorStop(0, '#5cc8f2cc'); water.addColorStop(1, '#075985ee')
      for (const [off, fill] of [[2, '#38bdf866'], [0, water]]) {
        c.beginPath(); c.moveTo(0, 300)
        for (let x = 0; x <= 300; x += 6) c.lineTo(x, y + Math.sin(x / 28 + t / 300 + off) * amp)
        c.lineTo(300, 300); c.fillStyle = fill; if (h > .005) c.fill()
      }
      c.fillStyle = '#ffffff70'
      for (let i = 0; i < 12; i++) { const by = 285 - ((t / 25 + i * 47) % Math.max(1, 285 - y)); if (h > .02) { c.beginPath(); c.arc(75 + i * 37 % 150, by, 1 + i % 3, 0, 7); c.fill() } }
      c.restore()
      if (d > .01) { c.strokeStyle = '#38bdf8cc'; c.lineWidth = 7 + Math.sin(t / 40) * 2; c.beginPath(); c.moveTo(150, 0); c.lineTo(150 + Math.sin(t / 90) * 2, y); c.stroke() }
      c.strokeStyle = '#5b666e'; c.lineWidth = 4; c.beginPath(); c.ellipse(150, 70, 110, 20, 0, 0, 7); c.stroke(); shape(); c.lineWidth = 2; c.stroke()
      id = requestAnimationFrame(draw)
    }
    id = requestAnimationFrame(draw); return () => cancelAnimationFrame(id)
  }, [])
  return <canvas ref={ref} width="300" height="300" role="img" aria-label={`Survey ${Math.round(level * 100)}% done`} />
}
function Files({ q }) {
  const [urls, setUrls] = useState([]), [note, setNote] = useState(''), max = q.many ? 5 : 1
  // only real pictures get in: the type must match and the browser must be able to decode it
  async function add(list) {
    const good = []
    for (const f of list) if (/^image\/(jpeg|png|webp)$/.test(f.type)) try { await createImageBitmap(f); good.push(f) } catch {}
    setNote(good.length < list.length ? 'Only JPG, PNG or WebP pictures can be added.' : q.many && q.files.length + good.length > max ? 'You can add up to 5 photos.' : '')
    if (good.length) q.setFiles(old => q.many ? [...old, ...good].slice(0, max) : [good[0]])
  }
  useEffect(() => { const paste = e => { if (e.clipboardData.files.length) { e.preventDefault(); add([...e.clipboardData.files]) } }
    addEventListener('paste', paste); return () => removeEventListener('paste', paste) })
  useEffect(() => { let on = true; Promise.all(q.files.map(f => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(f) }))).then(u => on && setUrls(u)); return () => { on = false } }, [q.files])
  return <><input type="file" aria-label={q.q} accept="image/jpeg,image/png,image/webp" multiple={q.many} onChange={e => { add([...e.target.files]); e.target.value = '' }} />
    <small>You can also copy a picture and paste it here (Ctrl+V).</small><p role="alert">{note}</p>
    <div className="thumbs">{urls.map((u, i) => <figure key={i}><img className="thumb" src={u} alt={`Picture ${i + 1}`} />
      <button type="button" className="plain danger" onClick={() => q.setFiles(old => old.filter((_, n) => n !== i))}>Delete</button></figure>)}</div></>
}
export default function Survey({ steps, onDone }) {
  const [n, setN] = useState(0), [err, setErr] = useState(''), q = steps[n]
  const go = i => { setErr(''); setN(i) }
  const next = () => q.check && !q.check(q.value) ? setErr(q.error) : go(n + 1)
  return <main className="survey"><Bucket level={n / steps.length} /><b>{Math.round(n / steps.length * 100)}%</b>
    {q ? <div key={n} data-enter><h2>{q.q}</h2>
      {q.options?.map(([v, l]) => <button key={v} className="plain" aria-pressed={q.value === v} onClick={() => { q.set(v); go(n + 1) }}>{l}</button>)}
      {q.choice ? null : q.files ? <Files key={q.q} q={q} />
        : q.long ? <textarea autoFocus rows="4" maxLength="600" aria-label={q.q} placeholder={q.hint || 'Type here'} value={q.value} onChange={e => q.set(e.target.value)} />
        : <input autoFocus aria-label={q.q} placeholder={q.options?.length ? 'Or type, then press Enter' : 'Type, then press Enter'} value={q.value} onChange={e => q.set(e.target.value)} />}
      <p role="alert">{err}</p>{n > 0 && <button className="plain" onClick={() => go(n - 1)}>Back</button>} {q.skip && <button className="plain" onClick={() => go(n + 1)}>Skip</button>} <button data-go onClick={next}>Next</button></div>
    : <div><h2>Bucket full!</h2><button autoFocus onClick={onDone}>Build and publish my website</button> <button className="plain" onClick={() => go(n - 1)}>Back</button></div>}</main>
}
