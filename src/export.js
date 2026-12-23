import JSZip from 'jszip'
const h = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
const COLORS = { sunset: '#c2410c', ocean: '#1d4ed8', leaf: '#166534', berry: '#6d28d9' }
export async function download(shop) {
  const d = shop.design || {}, b = { ...shop.brief, about: d.about || shop.brief?.about, tagline: { ...shop.brief?.tagline, ...(d.tagline && { en: d.tagline }) } }, zip = new JSZip()
  zip.file('index.html', `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${h(shop.name)}</title><link rel="stylesheet" href="style.css"></head><body class="${h(b.style)}">
<header><h1>${h(d.title || shop.name)}</h1><p>${h(b.tagline?.en)}</p></header><main><p>${h(b.about)}</p><p>${h([shop.hours, shop.address].filter(Boolean).join(' · '))}</p>${shop.email ? `<p><a href="mailto:${h(shop.email)}">${h(shop.email)}</a></p>` : ''}
<div class="grid">${shop.items.filter(x => x.available).map(x => `<article>${x.image ? `<img src="${h(x.image)}" alt="">` : ''}<h3>${h(x.en)}</h3><p>Rs. ${h(x.price)}</p><a class="order" href="https://wa.me/${h(shop.whatsapp)}?text=${encodeURIComponent('I would like to order ' + x.en)}">Order on WhatsApp</a></article>`).join('')}</div>
${(b.faq || []).map(f => `<details><summary>${h(f.q)}</summary><p>${h(f.a)}</p></details>`).join('')}</main></body></html>`)
  zip.file('style.css', `*{box-sizing:border-box}body{margin:0;font-family:system-ui,sans-serif;line-height:1.5;overflow-wrap:anywhere}header{background:${COLORS[b.theme] || COLORS.sunset};color:#fff;padding:3rem 1rem;text-align:center}main{max-width:70rem;margin:auto;padding:1rem}.grid{display:grid;gap:1rem;grid-template-columns:repeat(auto-fill,minmax(min(100%,14rem),1fr))}article{border:1px solid #8885;border-radius:1rem;padding:1rem}img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:.6rem}a.order{display:inline-block;padding:.6rem 1rem;background:#f2c230;color:#000;border-radius:2rem}.paper{font-family:Georgia,serif;background:#fffdf2}.night{background:#101329;color:#fff}.night a{color:#fc6}.night a.order{color:#000}.tiles article{border:2px solid;border-radius:1rem 0}`)
  zip.file('README.txt', 'Upload these files to any static host. This is a snapshot: download again after changing products. Orders from this copy go to WhatsApp only, not to your KadeLink dashboard.')
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(await zip.generateAsync({ type: 'blob' })), download: `${shop.slug}.zip` })
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
