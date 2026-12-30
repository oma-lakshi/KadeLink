// Orders go through here so bots must pass Turnstile first. Prices and totals still come from the database.
import { human } from '../../lib/turnstile.js'
const json = (d, status = 200) => Response.json(d, { status })
export async function onRequestPost({ request, env }) {
  if (request.headers.get('Origin') !== new URL(request.url).origin) return json({ error: 'Not allowed.' }, 403)
  if (+request.headers.get('Content-Length') > 20000) return json({ error: 'Too large.' }, 413)
  if (!env.SUPABASE_SECRET_KEY) return json({ error: 'SUPABASE_SECRET_KEY is missing.' }, 500)
  const b = await request.json().catch(() => null)
  if (!b) return json({ error: 'Bad order.' }, 400)
  if (!await human(env, b.token, request)) return json({ error: 'check' }, 403)
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/place_order`, { method: 'POST', headers: { apikey: env.SUPABASE_SECRET_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_shop: b.shop, p_customer: b.name, p_phone: '', p_note: b.note, p_lines: b.lines }) })
  const d = await r.json().catch(() => null)
  if (!r.ok) { console.log('place_order', r.status, d?.message); return json({ error: d?.message === 'busy' ? 'busy' : 'failed' }, d?.message === 'busy' ? 429 : 400) }
  return json({ id: d })
}
