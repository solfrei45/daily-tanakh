// GET  /api/stats  -> the signed-in player's saved daily history
// PUT  /api/stats  -> merge this device's history into the account and return the result
import { getUser, verifyRequestOrigin } from '@netlify/identity'
import { getStore } from '@netlify/blobs'
import { mergeDays } from '../../lib/merge.mjs'

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'private, no-store', 'netlify-cdn-cache-control': 'no-store' } })

export default async (req) => {
  const user = await getUser()
  if (!user) return json({ error: 'Sign in to sync your stats.' }, 401)

  const store = getStore({ name: 'daily-tanakh-players', consistency: 'strong' })
  const key = `user/${user.id}`
  const saved = (await store.get(key, { type: 'json' })) || { days: {} }

  if (req.method === 'GET') return json({ days: saved.days || {} })

  if (req.method === 'PUT') {
    const host = req.headers.get('x-forwarded-host') || req.headers.get('host')
    const allowedOrigins = [new URL(req.url).origin, host && `https://${host}`].filter(Boolean)
    try { verifyRequestOrigin(req, { allowedOrigins }) } catch { return json({ error: 'Request blocked.' }, 403) }
    const text = await req.text()
    if (text.length > 400000) return json({ error: 'Too much data.' }, 413)
    let body
    try { body = JSON.parse(text) } catch { return json({ error: 'Invalid data.' }, 400) }
    const days = mergeDays(saved.days, body && body.days)
    if (Object.keys(days).length > 5000) return json({ error: 'Too many days.' }, 413)
    await store.setJSON(key, { days, email: user.email || null, updatedAt: new Date().toISOString() })
    return json({ days })
  }

  return json({ error: 'Method not allowed.' }, 405)
}

export const config = { path: '/api/stats' }
