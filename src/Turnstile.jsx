import { useEffect, useRef } from 'react'
import { say } from './notices.js'
export const CHECK = import.meta.env.VITE_TURNSTILE_SITE_KEY
let loading
const load = () => loading ||= new Promise((ok, no) => {
  const s = Object.assign(document.createElement('script'), { src: 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit', onload: ok,
    onerror: () => { loading = undefined; s.remove(); no() } })
  document.head.append(s)
})
// a token works once: change the key to get a fresh one
export default function Turnstile({ onToken }) {
  const box = useRef()
  useEffect(() => {
    if (!CHECK) return
    let id, gone
    const failed = () => say('Security check did not load', 'Turn off ad blockers for this site, then refresh.')
    load().then(() => { if (!gone) id = window.turnstile.render(box.current, { sitekey: CHECK, callback: onToken, 'expired-callback': () => onToken(''), 'error-callback': failed }) }, failed)
    return () => { gone = true; if (id !== undefined) window.turnstile.remove(id) }
  }, [])
  return CHECK ? <div className="turnstile" ref={box} /> : null
}
