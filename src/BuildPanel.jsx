import { useEffect, useState } from 'react'
import { Progress } from './Building.jsx'
export default function BuildPanel({ log, busy }) {
  const ready = log.some(x => /website is ready/.test(x)), designing = log.some(x => /Design agent/.test(x))
  const [from, to] = ready ? [100, 100] : designing ? [45, 96] : log.some(x => /Question agent/.test(x)) ? [40, 40] : [5, 38]
  const [pct, setPct] = useState(from), [open, setOpen] = useState(() => innerWidth > 760)
  // an estimate: it creeps toward the next stage and only reaches 100 when the site is ready
  useEffect(() => { setPct(p => designing || ready ? Math.max(p, from) : from); if (!busy) return
    const t = setInterval(() => setPct(p => p + Math.max(0, to - p) * .025), 500); return () => clearInterval(t) }, [from, to, busy])
  const n = Math.round(pct)
  return <aside className={`panel${open ? ' open' : ''}`} aria-label="Build progress">
    <button className="plain tab" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? '✕' : `${n}%`}</button>
    <b className="pct">{n}%</b>
    <div className="bottle" role="img" aria-label={`${n} percent full`}><i style={{ height: `${n}%` }} /></div>
    <Progress log={log} busy={busy} />
    <ul className="says" aria-live="polite">{log.slice(-5).reverse().map((x, i) => <li key={log.length - i}>{x}</li>)}</ul>
  </aside>
}
