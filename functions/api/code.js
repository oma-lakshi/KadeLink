const json = (d, status = 200) => Response.json(d, { status })
export async function onRequestPost({ request, env }) {
  const url = new URL(request.url)
  if (request.headers.get('Origin') !== url.origin) return json({ error: 'Not allowed.' }, 403)
  const u = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, { headers: { apikey: env.SUPABASE_KEY, Authorization: request.headers.get('Authorization') || '' } })
  if (!u.ok) return json({ error: 'Sign in first.' }, 401)
  const { id, email } = await u.json()
  if (!env.SUPABASE_SECRET_KEY) return json({ error: 'SUPABASE_SECRET_KEY is missing in Cloudflare. Add it, then redeploy.' }, 500)
  if (!env.RESEND_API_KEY) return json({ error: 'RESEND_API_KEY is missing in Cloudflare. Add it, then redeploy.' }, 500)
  const c = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/issue_code`, { method: 'POST', headers: { apikey: env.SUPABASE_SECRET_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_user: id }) })
  if (!c.ok) {
    console.log('issue_code', c.status, await c.text())
    const why = c.status === 404 ? 'Run supabase/migration9.sql in the Supabase SQL editor.'
      : c.status === 401 || c.status === 403 ? 'Check SUPABASE_SECRET_KEY in Cloudflare: it must be the secret key of this project.'
      : 'Check the function logs in Cloudflare.'
    return json({ error: `Could not create a code (${c.status}). ${why}` }, 500)
  }
  const code = await c.json()
  if (!code) return json({ error: 'Wait a minute before asking again (10 codes a day).' }, 429)
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({
    from: env.MAIL_FROM || 'KadeLink <onboarding@resend.dev>', to: email, subject: `${code} is your KadeLink code`,
    text: `Your KadeLink code is ${code}. It expires in 10 minutes.`,
    html: `<div style="font-family:Arial;text-align:center;padding:24px;background:#e8eddf;color:#10231b"><h2>Your KadeLink code</h2><p style="font-size:36px;font-weight:bold;letter-spacing:8px;user-select:all;-webkit-user-select:all">${code}</p><p><a href="${url.origin}/copy#${code}" style="background:#f2c230;color:#10231b;padding:12px 28px;border-radius:30px;text-decoration:none;font-weight:bold">Copy code</a></p><p>Expires in 10 minutes. If you did not ask for it, ignore this email.</p></div>` }) })
  if (!r.ok) { console.log(await r.text()); return json({ error: `Email failed (${r.status}). Check the Resend settings.` }, 502) }
  return json({ email })
}
