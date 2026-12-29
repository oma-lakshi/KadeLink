import { siWhatsapp, siInstagram, siFacebook, siTiktok, siYoutube, siX, siTelegram, siTripadvisor, siUbereats } from 'simple-icons'
import { Logo } from './Upload.jsx'
const BRANDS = { 'wa.me': siWhatsapp, 'instagram.com': siInstagram, 'facebook.com': siFacebook, 'fb.com': siFacebook, 'tiktok.com': siTiktok, 'youtube.com': siYoutube, 'youtu.be': siYoutube, 'x.com': siX, 'twitter.com': siX, 't.me': siTelegram, 'tripadvisor.com': siTripadvisor, 'ubereats.com': siUbereats }
const MAIL = 'M3 5h18a1 1 0 011 1v12a1 1 0 01-1 1H3a1 1 0 01-1-1V6a1 1 0 011-1zm9 8L4 7v2l8 6 8-6V7z'
const WEB = 'M12 2a10 10 0 100 20 10 10 0 000-20zm0 2c1.5 1.6 2.4 4.4 2.5 7h-5c.1-2.6 1-5.400 2.500-7zM4.100 11a8 8 0 015-6.400C8.200 6.400 7.600 8.600 7.500 11zm0 2h3.400c.1 2.400.7 4.600 1.600 6.400a8 8 0 01-5-6.400zm5.400 0h5c-.1 2.600-1 5.400-2.500 7-1.500-1.600-2.400-4.400-2.500-7zm5.400 6.400c.9-1.800 1.500-4 1.600-6.400h3.400a8 8 0 01-5 6.400zM16.500 11c-.1-2.400-.7-4.600-1.600-6.400a8 8 0 015 6.400z'
export default function Footer({ shop, design, title, heading }) {
  const ig = /^[\w.]{1,30}$/.test(shop.instagram || '') && `https://instagram.com/${shop.instagram}`
  const links = [`https://wa.me/${shop.whatsapp}`, ig, ...(design.links || [])].filter(u => /^https:\/\//.test(u || '')).map(u => {
    let host = ''; try { host = new URL(u).hostname.replace(/^(www|m)\./, '') } catch {}
    return { u, label: BRANDS[host]?.title || host, d: BRANDS[host]?.path || WEB }
  })
  if (shop.email) links.push({ u: `mailto:${shop.email}`, label: 'Email', d: MAIL })
  const map = shop.address?.match(/https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|(www\.)?google\.(com|lk|co\.[a-z]{2})\/maps|maps\.google\.(com|lk))\/?(?![\w.@-])\S*/)?.[0]
  const place = shop.address?.replace(map || '', '').trim()
  return <div className="end"><div className="end-grid">
    <div>{design.logo && <Logo src={design.logo} color={design.logoBg} />}<p><b>{title}</b></p></div>
    <div><h2>{heading}</h2>{shop.hours && <p>Open {shop.hours}</p>}
      {(map || place) && <p><a href={map || `https://www.google.com/maps/search/${encodeURIComponent(place)}`}>{place || 'Find us on Google Maps'}</a></p>}</div>
    <nav>{links.map(l => <a key={l.u} href={l.u} aria-label={l.label} title={l.label} target="_blank" rel="noreferrer"><svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d={l.d} /></svg></a>)}</nav>
  </div></div>
}
