// true when the visitor passed Cloudflare Turnstile, or when no secret is set yet
export async function human(env, token, request) {
  if (!env.TURNSTILE_SECRET_KEY) return true
  if (typeof token !== 'string' || !token || token.length > 2048) return false
  const body = new FormData()
  body.append('secret', env.TURNSTILE_SECRET_KEY); body.append('response', token); body.append('remoteip', request.headers.get('CF-Connecting-IP') || '')
  try { return (await (await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body })).json()).success === true } catch { return false }
}
