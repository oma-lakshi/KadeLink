import { Component } from 'react'
import './oops.css'
const COPY = {
  lost: ['404', 'This page wandered off', 'The link may be old or mistyped.'],
  shop: ['?', 'We can’t find that shop', 'Check the address, or ask the owner for a new link.'],
  denied: ['🔒', 'This isn’t your shop', 'Sign in with the Google account that owns it.'],
  gone: ['', 'Looks like this project is not available anymore', 'It may have been deleted.'],
  net: ['…', 'We couldn’t connect', 'Check your internet, then try again.'],
  crash: ['!', 'Something broke on our side', 'Your saved work is safe. Reload to try again.'],
}
// the little shop packs up and floats away on balloons
const Away = () => <svg viewBox="0 0 240 240" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
  <ellipse className="shade-away" cx="120" cy="228" rx="62" ry="6" fill="currentColor" stroke="none" />
  <g className="float">
    <path d="M120 122L86 70M120 122V52M120 122l36-50" strokeWidth="2" />
    <ellipse cx="82" cy="50" rx="19" ry="23" fill="#ffd25a" /><ellipse cx="160" cy="52" rx="19" ry="23" fill="#8fd3c1" /><ellipse cx="120" cy="30" rx="21" ry="26" fill="#ffb3a7" />
    <path d="M78 146v58h84v-58" fill="var(--wall)" /><path d="M70 146l12-24h76l12 24z" fill="#ffb3a7" />
    <path d="M70 146q8 11 17 0q8 11 17 0q8 11 16 0q8 11 17 0q8 11 17 0q8 11 16 0" />
    <path d="M98 176h.1M142 176h.1" strokeWidth="7" /><path d="M110 186q10 8 20 0" />
  </g>
</svg>
export default function Oops({ kind }) {
  const [sign, title, text] = COPY[kind]
  return <main className="oops">
    {kind === 'gone' ? <Away /> : <svg viewBox="0 0 240 200" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="120" cy="184" rx="90" ry="7" fill="currentColor" stroke="none" opacity=".12" />
      <path d="M48 82v100h144V82" /><path d="M36 82l18-40h132l18 40z" fill="#ffb3a7" />
      <path d="M36 82q14 18 28 0q14 18 28 0q14 18 28 0q14 18 28 0q14 18 28 0q14 18 28 0" />
      <path d="M86 125q8-6 16 0M138 125q8-6 16 0M105 160q15-14 30 0" />
      <path className="tear" d="M94 133q-7 11 0 13q7-2 0-13" fill="#7fb4ff" stroke="none" />
      <circle cx="194" cy="36" r="24" fill="#ffd25a" /><text x="194" y="45" textAnchor="middle" fontSize="22" fontWeight="800" fill="#1a1606" stroke="none">{sign}</text>
    </svg>}
    <h1>{title}</h1><p>{text}</p>
    <p>{(kind === 'crash' || kind === 'net') && <button className="plain" onClick={() => location.reload()}>Try again</button>}<a href="/">Go home</a></p>
  </main>
}
export class Guard extends Component {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  render() { return this.state.bad ? <Oops kind="crash" /> : this.props.children }
}
