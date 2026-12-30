import './oops.css'
// one banner for limits, offline and messages. textContent only, never HTML.
function show(id, title, text) {
  document.getElementById(id)?.remove()
  const el = Object.assign(document.createElement('div'), { id, className: 'note' }), body = document.createElement('div')
  const x = Object.assign(document.createElement('button'), { className: 'plain', textContent: '✕', ariaLabel: 'Dismiss', onclick: () => el.remove() })
  body.append(Object.assign(document.createElement('b'), { textContent: title }), Object.assign(document.createElement('span'), { textContent: text }))
  // swipe up to dismiss
  let y; el.ontouchstart = e => { y = e.touches[0].clientY }; el.ontouchend = e => { if (y - e.changedTouches[0].clientY > 30) el.remove() }
  el.setAttribute('role', 'alert'); el.append(body, x); document.body.append(el)
  return el
}
export const say = (title, text = '', ms = 7000) => { const el = show('note-toast', title, text); setTimeout(() => el.remove(), ms) }
// server and model errors, in words a shop owner understands
const PLAIN = [
  [/could not open that image/i, 'That picture would not open', 'Try a JPG or PNG photo.'],
  [/shop limit/i, 'You already have 3 shops', 'Delete one to make a new shop.'],
  [/all 20 AI requests/i, 'Daily limit reached', 'You have used today’s 20 AI builds. Try again tomorrow.'],
  [/missing|binding|migration|secret key/i, 'Something broke on our side', 'Please try again later.'],
  [/sign in|401|jwt|token/i, 'Please sign in again', 'Your sign-in ran out.'],
  [/fetch|network|lost connection|connection dropped|load failed/i, 'Connection problem', 'Check your internet, then try again.'],
  [/too large|413/i, 'That photo is too big', 'Try a smaller one.'],
  [/429|busy|agent|model|limit|timeout|50[0-9]/i, 'Our agents are busy', 'Please try again in a few minutes. Your details are saved.'],
]
export const friendly = raw => (PLAIN.find(p => p[0].test(raw)) || [0, 'Something went wrong', 'Please try again.']).slice(1)
export const oops = raw => say(...friendly(String(raw?.message || raw)))
const when = iso => {
  const d = new Date(iso); if (isNaN(d)) return ''
  const time = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  return d.toDateString() === new Date().toDateString() ? `today at ${time}` : `on ${d.toLocaleDateString([], { month: 'short', day: 'numeric' })} at ${time}`
}
export const limit = (title, reset) => show('note-limit', title, reset && when(reset) ? `Your limit resets ${when(reset)}.` : 'Please try again a little later.')
export const toast = text => say(String(text), '', 4000)
window.alert = toast
addEventListener('offline', () => show('note-net', 'You are offline', 'Check your connection. We will tell you when it is back.'))
addEventListener('online', () => { document.getElementById('note-net')?.remove(); toast('You are back online.') })
addEventListener('unhandledrejection', e => { if (!['AbortError', 'InvalidStateError'].includes(e.reason?.name)) oops(e.reason || '') })
if (/[?#&]error(_description)?=/.test(location.search + location.hash)) setTimeout(() => say('Sign-in did not finish', 'Please try signing in again.'), 0)
