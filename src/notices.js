import './oops.css'
// one banner for limits, offline and messages. textContent only, never HTML.
function show(id, title, text) {
  document.getElementById(id)?.remove()
  const el = Object.assign(document.createElement('div'), { id, className: 'note' }), body = document.createElement('div')
  const x = Object.assign(document.createElement('button'), { className: 'plain', textContent: '✕', ariaLabel: 'Dismiss', onclick: () => el.remove() })
  body.append(Object.assign(document.createElement('b'), { textContent: title }), Object.assign(document.createElement('span'), { textContent: text }))
  el.setAttribute('role', 'alert'); el.append(body, x); document.body.append(el)
  return el
}
const when = iso => {
  const d = new Date(iso); if (isNaN(d)) return ''
  const time = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  return d.toDateString() === new Date().toDateString() ? `today at ${time}` : `on ${d.toLocaleDateString([], { month: 'short', day: 'numeric' })} at ${time}`
}
export const limit = (title, reset) => show('note-limit', title, reset && when(reset) ? `Your limit resets ${when(reset)}.` : 'Please try again a little later.')
export const toast = text => { const el = show('note-toast', String(text), ''); setTimeout(() => el.remove(), 4000) }
window.alert = toast
addEventListener('offline', () => show('note-net', 'You are offline', 'Check your connection. We will tell you when it is back.'))
addEventListener('online', () => { document.getElementById('note-net')?.remove(); toast('You are back online.') })
