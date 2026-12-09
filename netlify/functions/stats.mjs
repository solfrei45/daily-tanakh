// GET  /api/stats  -> the signed-in player's saved daily history
// PUT  /api/stats  -> merge this device's history into the account and return the result
import { getUser, verifyRequestOrigin } from '@netlify/identity'
import { getStore } from '@netlify/blobs'
import { mergeDays } from '../../lib/merge.mjs'

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'private, no-store', 'netlify-cdn-cache-control': 'no-store' },
  })

const STORE = 'daily-tanakh-players'

// Strong consistency means a phone sees a laptop's save right away. If this
// environment can't provide it, fall back to the default store rather than failing.
async function openStore(key) {
  try {
    const strong = getStore({ name: STORE, consistency: 'strong' })
    return { store: strong, saved: await strong.get(key, { type: 'json' }) }
  } catch (err) {
    console.warn('Strong-consistency read failed, using default store:', err && err.message)
    const store = getStore(STORE)
    return { store, saved: await store.get(key, { type: 'json' }) }
  }
}

async function handle(req) {
  let user = null
  try {
    user = await getUser()
  } catch (err) {
    console.error('getUser failed:', err)
  }
  if (!user || !user.id) return json({ error: 'Sign in to sync your stats.' }, 401)

  const key = `user/${user.id}`
  const { store, saved: savedRaw } = await openStore(key)
  const saved = savedRaw || { days: {} }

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

export default async (req) => {
  try {
    return await handle(req)
  } catch (err) {
    console.error('stats function failed:', err)
    const msg = String((err && (err.name ? err.name + ': ' : '') + err.message) || err).slice(0, 200)
    return json({ error: `Server error: ${msg}` }, 500)
  }
}

export const config = { path: '/api/stats' }
