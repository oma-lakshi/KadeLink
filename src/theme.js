// Floating light/dark button. The new theme spreads out from the button behind a red ring.
const root = document.documentElement
const save = t => { try { localStorage.setItem('theme', t) } catch {} }
let start; try { start = localStorage.getItem('theme') } catch {}
root.dataset.theme = start || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
const btn = Object.assign(document.createElement('button'), { className: 'plain theme-btn', type: 'button' })
const label = () => { const d = root.dataset.theme === 'dark'; btn.textContent = d ? '☀' : '☾'; btn.ariaLabel = d ? 'Use light mode' : 'Use dark mode' }
label(); document.body.append(btn)
btn.onclick = () => {
  const r = btn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  const flip = () => { root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'; save(root.dataset.theme); label(); dispatchEvent(new Event('kade-theme')) }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return flip()
  const time = { duration: 750, easing: 'ease-in-out' }
  const ring = Object.assign(document.createElement('div'), { className: 'ring' })
  Object.assign(ring.style, { left: x + 'px', top: y + 'px' }); document.body.append(ring)
  ring.animate([{ width: '3rem', height: '3rem' }, { width: far * 2 + 'px', height: far * 2 + 'px' }], time).onfinish = () => ring.remove()
  if (!document.startViewTransition) return flip()
  document.startViewTransition(flip).ready.then(() => root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { ...time, pseudoElement: '::view-transition-new(root)' }))
}
