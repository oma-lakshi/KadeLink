// The only door to the background jobs: each signed-in user reaches just their own
export async function onRequest({ request, env }) {
  const json = (error, status) => Response.json({ error }, { status })
  if (request.method !== 'GET' && request.headers.get('Origin') !== new URL(request.url).origin) return json('Not allowed.', 403)
  if (+request.headers.get('Content-Length') > 5_000_000) return json('Too large.', 413)
  const u = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, { headers: { apikey: env.SUPABASE_KEY, Authorization: request.headers.get('Authorization') || '' } })
  if (!u.ok) return json('Sign in first.', 401)
  if (!env.JOBS) return json('The JOBS binding is missing in Cloudflare.', 500)
  return env.JOBS.get(env.JOBS.idFromName((await u.json()).id)).fetch(request)
}
