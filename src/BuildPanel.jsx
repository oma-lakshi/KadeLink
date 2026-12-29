import { useEffect, useState } from 'react'
import { Progress } from './Building.jsx'
// [seconds, percent] points. It is a guess from the clock, so reopening the tab shows the same level.
// The lower and middle part fills more slowly than the top.
const READ = [[0, 5], [25, 24], [40, 36], [90, 39]], DESIGN = [[0, 42], [80, 68], [120, 88], [240, 96]]
const along = (points, s) => {
  const i = points.findIndex(p => p[0] > s)
  if (i < 0) return points.at(-1)[1]
  if (!i) return points[0][1]
  const [a, x] = points[i - 1], [b, y] = points[i]
  return x + (y - x) * (s - a) / (b - a)
}
export default function BuildPanel({ log, busy, times }) {
  const ready = log.some(x => /website is ready/.test(x))
  const guess = () => ready ? 100 : times.design ? along(DESIGN, (Date.now() - times.design) / 1000) : along(READ, (Date.now() - (times.start || Date.now())) / 1000)
  const [pct, setPct] = useState(guess), [open, setOpen] = useState(() => innerWidth > 760)
  useEffect(() => { setPct(guess()); if (!busy) return
    const t = setInterval(() => setPct(guess()), 500); return () => clearInterval(t) }, [ready, times.start, times.design, busy])
  const n = Math.round(pct)
  return <aside className={`panel${open ? ' open' : ''}`} aria-label="Build progress">
    <button className="plain tab" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? '✕' : `${n}%`}</button>
    <b className="pct">{n}%</b>
    <div className="bottle" role="img" aria-label={`${n} percent full`}><i style={{ height: `${n}%` }} /></div>
    <Progress log={log} busy={busy} />
    <ul className="says" aria-live="polite">{log.slice(-5).reverse().map((x, i) => <li key={log.length - i}>{x}</li>)}</ul>
  </aside>
}
