// drag-and-zoom cropper. Resolves to a new File in the wanted shape, or null if cancelled.
export async function crop(file, ratio, { logo, round } = {}) {
  const img = await createImageBitmap(file)
  const W = logo ? 600 : 1600, H = Math.round(W / ratio)
  const d = document.createElement('dialog')
  d.className = 'crop'
  d.innerHTML = `<b>Move and zoom your picture</b><canvas width="${W}" height="${H}" tabindex="0" aria-label="Drag or use arrow keys to move"${round ? ' class="round"' : ''}></canvas>
    <label>Zoom <input type="range" min="0" max="100"></label><form method="dialog"><button class="plain" value="">Cancel</button><button value="ok">Use photo</button></form>`
  const c = d.querySelector('canvas'), x = c.getContext('2d'), range = d.querySelector('input')
  const cover = Math.max(W / img.width, H / img.height), min = logo ? Math.min(W / img.width, H / img.height) : cover, max = cover * 4
  let z = cover, px = 0, py = 0
  const draw = () => {
    const w = img.width * z, h = img.height * z, lx = Math.abs(w - W) / 2, ly = Math.abs(h - H) / 2
    px = Math.max(-lx, Math.min(lx, px)); py = Math.max(-ly, Math.min(ly, py))
    x.clearRect(0, 0, W, H)
    if (!logo) { x.fillStyle = '#fff'; x.fillRect(0, 0, W, H) }
    x.drawImage(img, (W - w) / 2 + px, (H - h) / 2 + py, w, h)
  }
  const move = (dx, dy) => { px += dx; py += dy; draw() }
  range.value = 100 * Math.log(cover / min) / Math.log(max / min) || 0
  range.oninput = () => { z = min * (max / min) ** (range.value / 100); draw() }
  c.onpointerdown = e => c.setPointerCapture(e.pointerId)
  c.onpointermove = e => { if (c.hasPointerCapture(e.pointerId)) { const k = W / c.clientWidth; move(e.movementX * k, e.movementY * k) } }
  c.onkeydown = e => { const s = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key]; if (s) { e.preventDefault(); move(...s) } }
  document.body.append(d); draw(); d.showModal()
  await new Promise(ok => d.addEventListener('close', ok, { once: true }))
  d.remove()
  if (d.returnValue !== 'ok') return null
  const type = logo ? 'image/png' : 'image/jpeg'
  const blob = await new Promise(ok => c.toBlob(ok, type, 0.9))
  return new File([blob], logo ? 'logo.png' : 'photo.jpg', { type })
}
