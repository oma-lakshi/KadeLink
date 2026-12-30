import { useEffect, useState } from 'react'
import ShopNav, { PAGES } from './ShopNav.jsx'
import './shop.css'
import Menu from './Menu.jsx'
import Oops from './Oops.jsx'
import Footer from './Footer.jsx'
import AgentPage from './AgentPage.jsx'
export const SECTIONS = ['menu', 'about', 'faq', 'contact']

// blank, "-" or "no" is not a story
const told = s => { const t = (s || '').replace(/[\u200B-\u200D\uFEFF]/g, '').trim(); return /[\p{L}\p{N}]/u.test(t) && !/^(no|none|nothing|n\/?a|skip)\.?$/i.test(t) }
const SOON = { en: 'Festival offers coming soon', si: 'උත්සව දීමනා ළඟදීම', ta: 'பண்டிகை சலுகைகள் விரைவில்' }
function Festive({ data, lang }) {
  if (!data?.on) return null
  return <aside className="festive">{data.image && <img src={data.image} alt="" />}{(data.text || !data.image) && <p>{data.text || SOON[lang]}</p>}</aside>
}

export function ShopView({ db, shop, design = shop.design || {}, preview }) {
  const [lang, setLang] = useState('en')
  const multi = shop.page?.html?.includes('data-page'), path = () => PAGES.find(([k]) => k === location.pathname.split('/')[3])?.[0] || 'home'
  const [at, setAt] = useState(() => preview ? 'home' : path())
  const goPage = k => { if (!preview) history.pushState({}, '', `/s/${shop.slug}${k === 'home' ? '' : '/' + k}`); setAt(k); scrollTo(0, 0) }
  useEffect(() => { const back = () => setAt(path()); addEventListener('popstate', back); return () => removeEventListener('popstate', back) }, [])
  useEffect(() => { if (preview) return
    document.title = shop.name
    const icon = document.querySelector('link[rel=icon]'); if (icon && design.logo) { icon.removeAttribute('type'); icon.href = design.logo }
  }, [])
  const b = shop.brief || {}, t = (k, fallback) => (lang === 'en' && design[k]) || fallback
  const items = [...shop.items].filter(x => x.available).sort((a, z) => a.id - z.id)
  const menu = <Menu db={db} shop={shop} items={items} lang={lang} cats={design.cats} preview={preview} />
  const parts = {
    menu: <section id="menu"><h2>{t('menuTitle', 'Our menu')}</h2>{menu}</section>,
    about: (design.about || b.about) && <section className="split">{design.aboutImage && <img src={design.aboutImage} alt="" />}
      <div><h2>{t('aboutTitle', 'About us')}</h2><p>{design.about || b.about}</p>{b.highlights?.map(x => <p className="tick" key={x}>{x}</p>)}</div></section>,
    faq: b.faq?.length > 0 && <section><h2>Questions</h2>{b.faq.map(f => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</section>,
    contact: <footer><h2>{t('contactTitle', 'Visit or call')}</h2>
      {shop.hours && <p>Open {shop.hours}</p>}
      {shop.address && <p><a href={`https://www.google.com/maps/search/${encodeURIComponent(shop.address)}`}>{shop.address}</a></p>}
      <p><a href={`https://wa.me/${shop.whatsapp}`}>WhatsApp +{shop.whatsapp}</a></p>
      {/^[\w.]{1,30}$/.test(shop.instagram || '') && <p><a href={`https://instagram.com/${shop.instagram}`}>@{shop.instagram}</a></p>}
      {shop.email && <p><a href={`mailto:${shop.email}`}>{shop.email}</a></p>}</footer>
  }
  const list = [...new Set([...(design.order || []), ...SECTIONS])].filter(k => parts[k])
  const photo = design.hero || design.gallery?.[0], lead = multi && at === 'home' && photo, rest = design.gallery?.filter(u => u !== photo), more = (rest?.length > 1 ? rest : design.gallery)?.slice(0, 5)
  if (shop.page?.html) return <div lang={lang}>
    <ShopNav logo={design.logo} logoBg={design.logoBg} name={design.title || shop.name} at={multi && at} go={goPage} lang={lang} setLang={setLang} />
    {lead && <header className="lead"><img src={photo} alt="" /><h1>{design.title || shop.name}</h1><p>{t('tagline', b.tagline?.[lang] || '')}</p>
      <button className="plain" onClick={() => goPage('menu')}>{t('button', { en: 'See our products', si: 'අපේ නිෂ්පාදන', ta: 'எங்கள் பொருட்கள்' }[lang])}</button></header>}
    {(!multi || at === 'home') && <Festive data={design.festive} lang={lang} />}
    <AgentPage page={shop.page} lang={lang} at={multi && at} go={goPage} hideHero={!!lead}
      slots={{ menu,
        gallery: more?.length > 0 && <div className="gallery fan">{more.map((u, i) => <img key={u} src={u} alt="" loading="lazy" style={{ '--i': i - (more.length - 1) / 2 }} />)}</div> }} />
    {told(design.story) && (!multi || at === 'home' || at === 'about') && <section className="story"><h2>{{ en: 'How it all began', si: 'අපි ආරම්භ කළ හැටි', ta: 'எங்கள் தொடக்கம்' }[lang]}</h2><p>{design.story}</p></section>}
    <Footer shop={shop} design={design} title={design.title || shop.name} heading={t('contactTitle', 'Visit or call')} />
  </div>
  return <div className={`site k-${b.style || 'board'} c-${b.theme || 'sunset'}${preview ? ' preview' : ''}`} lang={lang}>
    <header className="top">
      {shop.video ? <video src={shop.video} autoPlay muted loop playsInline /> : design.hero && <img src={design.hero} alt="" />}
      <nav><b>{design.title || shop.name}</b><span>{[['en', 'EN'], ['si', 'සිං'], ['ta', 'த']].map(([k, l]) => <button key={k} className="plain" aria-pressed={lang === k} onClick={() => setLang(k)}>{l}</button>)}</span></nav>
      <div><h1>{t('tagline', b.tagline?.[lang] || shop.name)}</h1><a className="cta" href="#menu">{t('button', 'Order now')}</a></div>
    </header>
    <Festive data={design.festive} lang={lang} />
    {list.map(k => <div key={k}>{parts[k]}</div>)}
  </div>
}

export default function Shop({ db, slug }) {
  const [shop, setShop] = useState()
  useEffect(() => { db.rpc('public_shop', { p_slug: slug })
    .then(r => r.error?.code === 'PGRST202' ? db.from('shops').select('*, items(*)').eq('slug', slug).maybeSingle() : r)
    .then(({ data, error }) => setShop(error ? false : data), () => setShop(false)) }, [slug])
  if (shop === undefined) return <main className="board">Opening…</main>
  if (!shop) return <Oops kind={shop === false ? 'net' : 'shop'} />
  return <ShopView db={db} shop={shop} />
}
