// Checks the sign-in token the browser sends in the "x-dt-auth" header.
// (Netlify's function runtime crashes when a valid Identity token arrives as the
// nf_jwt cookie or an Authorization header, so the browser sends neither and we
// ask the site's Identity service about the token ourselves.)
export function siteOrigin(req, context) {
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host')
  if (host) return `https://${host}`
  if (context && context.site && context.site.url) return new URL(context.site.url).origin
  return new URL(req.url).origin
}

export async function verifiedUser(req, context) {
  const token = req.headers.get('x-dt-auth')
  if (!token || token.length > 8000) return null
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 5000)
  try {
    const r = await fetch(`${siteOrigin(req, context)}/.netlify/identity/user`, {
      headers: { authorization: `Bearer ${token}` },
      signal: ctrl.signal,
    })
    if (!r.ok) return null
    const u = await r.json()
    return u && u.id ? { id: u.id, email: u.email || null, name: (u.user_metadata && (u.user_metadata.full_name || u.user_metadata.name)) || null } : null
  } finally {
    clearTimeout(timer)
  }
}

export const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'private, no-store', 'netlify-cdn-cache-control': 'no-store' },
  })
