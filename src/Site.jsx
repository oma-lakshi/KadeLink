import { useEffect, useState } from 'react'
import ShopNav, { PAGES } from './ShopNav.jsx'
import './shop.css'
import AgentPage from './AgentPage.jsx'
export const SECTIONS = ['menu', 'about', 'faq', 'contact']

export function ShopView({ db, shop, design = shop.design || {}, preview }) {
  const [lang, setLang] = useState('en'), [cart, setCart] = useState({}), [who, setWho] = useState({ name: '', phone: '', note: '' }), [err, setErr] = useState('')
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
  const picked = items.filter(x => cart[x.id] > 0), total = picked.reduce((s, x) => s + x.price * cart[x.id], 0)
  const add = (id, d) => setCart({ ...cart, [id]: Math.max(0, Math.min(50, (cart[id] || 0) + d)) })
  async function order() {
    if (preview) return setErr('Ordering is off in the preview.')
    if (!who.name.trim()) return setErr('Add your name so the shop knows who to call.')
    const { data: id, error } = await db.rpc('place_order', { p_shop: shop.id, p_customer: who.name, p_phone: who.phone, p_note: who.note, p_lines: picked.map(x => ({ id: x.id, qty: cart[x.id] })) })
    if (error) return setErr('Could not send the order. Try again in a minute.')
    const text = `Order #${id.slice(0, 4).toUpperCase()} for ${shop.name}\nName: ${who.name}${who.phone ? '\nPhone: ' + who.phone : ''}\n${picked.map(x => `${cart[x.id]} x ${x.en}`).join('\n')}\nTotal Rs. ${total}${who.note ? '\nNote: ' + who.note : ''}`
    location.href = `https://wa.me/${shop.whatsapp}?text=${encodeURIComponent(text)}`
  }
  const parts = {
    menu: <section id="menu"><h2>{t('menuTitle', 'Our menu')}</h2>{!items.length && <p>Products are coming soon.</p>}
      <div className="cards">{items.map(x => <article key={x.id}>
        <div className="pic">{x.image ? <img src={x.image} alt="" loading="lazy" /> : <span>{(x[lang] || x.en)[0]}</span>}</div>
        <h3>{x[lang] || x.en}</h3><div className="buy"><b>Rs. {x.price}</b>
          {cart[x.id] ? <span><button className="step" aria-label="less" onClick={() => add(x.id, -1)}>−</button> {cart[x.id]} <button className="step" aria-label="more" onClick={() => add(x.id, 1)}>+</button></span>
            : <button className="plain add" onClick={() => add(x.id, 1)}>Add</button>}</div></article>)}</div></section>,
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
  const cartBox = total > 0 && <aside className="cart" data-enter>{['name', 'phone', 'note'].map(k => <input key={k} aria-label={k} placeholder={k === 'name' ? 'Your name' : `Your ${k} (optional)`} value={who[k]} onChange={e => setWho({ ...who, [k]: e.target.value })} />)}
      <p role="alert">{err}</p><button className="cta" data-go onClick={order}>Send order on WhatsApp, Rs. {total}</button></aside>
  const photo = design.hero || design.gallery?.[0], lead = multi && at === 'home' && photo, more = design.gallery?.filter(u => u !== photo)
  if (shop.page?.html) return <div lang={lang}>
    <ShopNav logo={design.logo} name={design.title || shop.name} at={multi && at} go={goPage} lang={lang} setLang={setLang} />
    {lead && <header className="lead"><img src={photo} alt="" /><h1>{design.title || shop.name}</h1><p>{t('tagline', b.tagline?.[lang] || '')}</p>
      <button className="plain" onClick={() => goPage('menu')}>{t('button', { en: 'See our products', si: 'අපේ නිෂ්පාදන', ta: 'எங்கள் பொருட்கள்' }[lang])}</button></header>}
    <AgentPage page={shop.page} lang={lang} at={multi && at} go={goPage} hideHero={!!lead}
      slots={{ menu: <>{parts.menu.props.children[2]}{cartBox}</>,
        gallery: more?.length > 0 && <div className="gallery">{more.map(u => <img key={u} src={u} alt="" loading="lazy" />)}</div> }} />
    {design.story && (!multi || at === 'home' || at === 'about') && <section className="story"><h2>{{ en: 'How it all began', si: 'අපි ආරම්භ කළ හැටි', ta: 'எங்கள் தொடக்கம்' }[lang]}</h2><p>{design.story}</p></section>}
    <div className="end">{parts.contact.props.children}{design.logo && <img src={design.logo} alt="" />}<p><b>{design.title || shop.name}</b></p></div>
  </div>
  return <div className={`site k-${b.style || 'board'} c-${b.theme || 'sunset'}${preview ? ' preview' : ''}`} lang={lang}>
    <header className="top">
      {shop.video ? <video src={shop.video} autoPlay muted loop playsInline /> : design.hero && <img src={design.hero} alt="" />}
      <nav><b>{design.title || shop.name}</b><span>{[['en', 'EN'], ['si', 'සිං'], ['ta', 'த']].map(([k, l]) => <button key={k} className="plain" aria-pressed={lang === k} onClick={() => setLang(k)}>{l}</button>)}</span></nav>
      <div><h1>{t('tagline', b.tagline?.[lang] || shop.name)}</h1><a className="cta" href="#menu">{t('button', 'Order now')}</a></div>
    </header>
    {list.map(k => <div key={k}>{parts[k]}</div>)}
    {cartBox}
  </div>
}

export default function Shop({ db, slug }) {
  const [shop, setShop] = useState()
  useEffect(() => { db.from('shops').select('*, items(*)').eq('slug', slug).maybeSingle().then(({ data }) => setShop(data)) }, [slug])
  if (!shop) return <main className="board">{shop === undefined ? 'Opening…' : 'No shop at this link. Check the address.'}</main>
  return <ShopView db={db} shop={shop} />
}
