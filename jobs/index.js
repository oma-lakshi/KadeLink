// Runs the agents in the background, so closing the tab never stops a build. One Job per user.
import { DurableObject } from 'cloudflare:workers'
import { onRequestPost } from '../functions/api/read.js'
const PART = 500000
export class Job extends DurableObject {
  async fetch(req) {
    const s = this.ctx.storage, job = await s.get('job')
    if (req.method === 'GET') {
      if (job?.status === 'running' && Date.now() - job.at > 12 * 60000) Object.assign(job, { status: 'error', error: 'The build stopped. Press Try again.' }), await s.put('job', job)
      return Response.json({ job: job || null, now: Date.now() })
    }
    if (req.method === 'DELETE') { if (job?.status !== 'running') await s.deleteAll(); return Response.json({}) }
    if (job?.status === 'running') return Response.json({})
    const text = await req.text(), { kind, draft } = JSON.parse(text)
    // a design that was made but not published is kept for Try again
    const design = job?.status === 'error' && job.draft === draft && kind === 'build' && await s.get('design')
    await s.deleteAll()
    const parts = Math.ceil(text.length / PART)
    for (let i = 0; i < parts; i++) await s.put('in' + i, text.slice(i * PART, (i + 1) * PART))
    if (design) await s.put('design', design)
    await s.put('req', { parts, url: req.url, origin: req.headers.get('Origin'), auth: req.headers.get('Authorization') })
    await s.put('job', { kind, draft, status: 'running', steps: [], notes: [], at: Date.now() })
    await s.setAlarm(Date.now())
    return Response.json({})
  }
  async alarm() {
    const s = this.ctx.storage, job = await s.get('job'), r = await s.get('req')
    if (job?.status !== 'running' || !r) return
    try {
      let text = ''
      for (let i = 0; i < r.parts; i++) text += await s.get('in' + i)
      const { body, publish } = JSON.parse(text)
      let result = await s.get('design')
      if (!result) {
        const res = await onRequestPost({ env: this.env, request: new Request(new URL('/api/read', r.url), { method: 'POST', headers: { Origin: r.origin, Authorization: r.auth }, body: JSON.stringify(body) }) })
        if (!res.ok) { const e = await res.json().catch(() => ({})); throw Object.assign(new Error(e.error || `Server error ${res.status}`), { limit: res.status === 429, reset: e.reset }) }
        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
        let buf = ''
        for (;;) {
          const { value, done } = await reader.read(); if (done) break
          const lines = (buf + value).split('\n'); buf = lines.pop()
          for (const line of lines) {
            const e = JSON.parse(line)
            if (e.error) throw Object.assign(new Error(e.error), { limit: e.limit })
            job.steps.push({ step: e.step, t: Date.now() }); if (e.notes) job.notes = e.notes; if (e.result) result = e.result
            await s.put('job', job)
          }
        }
        if (!result) throw new Error('Connection dropped. Press Try again.')
      }
      if (job.kind === 'build') { await s.put('design', result); job.slug = await this.publish(publish, result, r.auth, job) }
      else job.result = result
      job.status = 'done'
    } catch (e) { Object.assign(job, { status: 'error', error: e.message, limit: !!e.limit, reset: e.reset }) }
    await s.put('job', job)
    // drop the photo and the sign-in token as soon as they are no longer needed
    await s.delete(['req', ...Array.from({ length: r.parts }, (_, i) => 'in' + i)])
  }
  async publish({ row, items }, d, auth, job) {
    const db = (path, init) => fetch(`${this.env.SUPABASE_URL}/rest/v1/${path}`, { ...init, headers: { apikey: this.env.SUPABASE_KEY, Authorization: auth, 'Content-Type': 'application/json', Prefer: 'return=representation' } })
    const find = async () => (await (await db(`shops?slug=eq.${row.slug}&select=id,items(id)`)).json())[0]
    let shop = await find()
    if (!shop) {
      const r = await db('shops', { method: 'POST', body: JSON.stringify({ ...row, brief: { tagline: d.tagline }, page: d.page }) })
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).message || 'Could not publish.')
      shop = await find()
    }
    if (items.length && !shop.items.length) {
      const r = await db('items', { method: 'POST', body: JSON.stringify(items.map(x => ({ ...x, shop_id: shop.id }))) })
      if (!r.ok) job.warn = 'Published, but products were not saved. Add them in the dashboard.'
    }
    return row.slug
  }
}
export default { fetch: () => new Response('Not found', { status: 404 }) }
