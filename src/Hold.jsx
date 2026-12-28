import { useRef, useState } from 'react'
// Press and hold: the button grows, fills with red, bursts, and its window flashes red.
export default function Hold({ children, onDone, ...p }) {
  const [state, set] = useState(''), t = useRef()
  const stop = () => { clearTimeout(t.current); set(s => s === 'holding' ? '' : s) }
  const start = e => {
    if (state || e.button > 0) return
    const el = e.currentTarget; set('holding')
    t.current = setTimeout(() => {
      set('burst'); navigator.vibrate?.(60)
      const win = el.closest('fieldset,.ctx,.editor,main') || document.body
      win.classList.add('flash')
      setTimeout(() => { win.classList.remove('flash'); set(''); onDone() }, 650)
    }, 1500)
  }
  const key = e => e.key === ' ' || e.key === 'Enter'
  return <button type="button" {...p} className={`plain hold ${state}`} title="Press and hold"
    onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
    onKeyDown={e => { if (key(e)) { e.preventDefault(); if (!e.repeat) start(e) } }} onKeyUp={e => key(e) && stop()}
    onClick={e => e.stopPropagation()} onContextMenu={e => e.preventDefault()}><span>{children} (hold)</span></button>
}
