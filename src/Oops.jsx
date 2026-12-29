import { Component } from 'react'
import './oops.css'
const COPY = {
  lost: ['404', 'This page wandered off', 'The link may be old or mistyped.'],
  shop: ['?', 'We can’t find that shop', 'Check the address, or ask the owner for a new link.'],
  denied: ['🔒', 'This isn’t your shop', 'Sign in with the Google account that owns it.'],
  net: ['…', 'We couldn’t connect', 'Check your internet, then try again.'],
  crash: ['!', 'Something broke on our side', 'Your saved work is safe. Reload to try again.'],
}
export default function Oops({ kind }) {
  const [sign, title, text] = COPY[kind]
  return <main className="oops">
    <svg viewBox="0 0 240 200" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="120" cy="184" rx="90" ry="7" fill="currentColor" stroke="none" opacity=".12" />
      <path d="M48 82v100h144V82" /><path d="M36 82l18-40h132l18 40z" fill="#ffb3a7" />
      <path d="M36 82q14 18 28 0q14 18 28 0q14 18 28 0q14 18 28 0q14 18 28 0q14 18 28 0" />
      <path d="M86 125q8-6 16 0M138 125q8-6 16 0M105 160q15-14 30 0" />
      <path className="tear" d="M94 133q-7 11 0 13q7-2 0-13" fill="#7fb4ff" stroke="none" />
      <circle cx="194" cy="36" r="24" fill="#ffd25a" /><text x="194" y="45" textAnchor="middle" fontSize="22" fontWeight="800" fill="#1a1606" stroke="none">{sign}</text>
    </svg>
    <h1>{title}</h1><p>{text}</p>
    <p>{(kind === 'crash' || kind === 'net') && <button className="plain" onClick={() => location.reload()}>Try again</button>}<a href="/">Go home</a></p>
  </main>
}
export class Guard extends Component {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  render() { return this.state.bad ? <Oops kind="crash" /> : this.props.children }
}
