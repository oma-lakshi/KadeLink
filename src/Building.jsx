const STAGES = [['Reading your shop', /Menu agent|Vision/], ['Asking what’s missing', /Question agent/], ['Designing your site', /Design agent/], ['Website ready', /website is ready/]]
export function Progress({ log, busy }) {
  const at = STAGES.reduce((n, [, re], i) => log.some(x => re.test(x)) ? i : n, 0)
  return <div className="progress"><b>Agent progress</b><ol>{STAGES.map(([name], i) => <li key={name} className={i < at ? 'done' : i === at ? (busy ? 'now' : 'stop') : ''}>{name}</li>)}</ol></div>
}
const GETS = ['Your products', 'Your own dashboard', '6-digit email code', 'Private order list']
const ABOUT = [
  ['Your own dashboard', 'See orders, change prices, mark things sold out and get your QR code.'],
  ['Locked to you', 'Google sign-in, plus a code sent to your email before you can make changes.'],
  ['Private orders', 'Only the shop owner can see customer orders.'],
  ['Totals you can trust', 'The database works out every total, so a customer can’t change a price.']]
export default function Building() {
  return <><svg className="kade" viewBox="0 0 400 260" role="img" aria-label="Your shop being built, with your products, your own dashboard, an emailed 6-digit code and a private order list">
    <rect x="40" y="70" width="240" height="170" fill="#fff8e1" stroke="#10231b" strokeWidth="3" />
    <g className="menu">{GETS.map((x, i) => <text key={x} x="66" y={122 + i * 30} style={{ animationDelay: `${i * .9}s` }}>✓ {x}</text>)}</g>
    <g className="shutter"><rect x="52" y="94" width="216" height="146" fill="#1d6b4f" />{[...Array(9)].map((_, i) => <path key={i} d={`M52 ${108 + i * 15}h216`} stroke="#10231b" />)}</g>
    <g className="sign"><rect x="30" y="30" width="260" height="52" rx="6" fill="#c7361f" /><text x="160" y="64" textAnchor="middle">Your shop</text></g>
    <g className="awning">{[...Array(8)].map((_, i) => <path key={i} d={`M${40 + i * 30} 82h30v12a15 12 0 0 1-30 0z`} fill={i % 2 ? '#fff8e1' : '#f2c230'} />)}</g>
    <g className="phone"><rect x="305" y="110" width="70" height="130" rx="12" fill="#10231b" /><rect x="311" y="122" width="58" height="104" fill="#e8eddf" /><g className="ping"><rect x="315" y="140" width="50" height="30" rx="8" fill="#25a366" /><text x="340" y="159" textAnchor="middle">Order!</text></g></g>
    <path d="M10 240h380" stroke="#10231b" strokeWidth="3" />
  </svg>
  <dl className="about">{ABOUT.map(([h, p]) => <div key={h}><dt>{h}</dt><dd>{p}</dd></div>)}</dl></>
}
