// GET  /api/stats  -> the signed-in player's saved daily history
// PUT  /api/stats  -> merge this device's history into the account and return the result
//
// The browser sends its sign-in token in an "x-dt-auth" header and no cookies.
// (Netlify's function runtime currently crashes with "Internal Error" whenever a
// valid Identity token arrives as the nf_jwt cookie or an Authorization header,
// so we check the token ourselves with the site's Identity service instead.)
import { getStore } from '@netlify/blobs'
import { mergeDays, mergePractice } from '../../lib/merge.mjs'
import { verifiedUser, siteOrigin, json } from '../../lib/auth.mjs'

const STORE = 'daily-tanakh-players'

async function openStore(key) {
  try {
    const store = getStore({ name: STORE, consistency: 'strong' })
    return { store, saved: await store.get(key, { type: 'json' }) }
  } catch (err) {
    console.warn('Strong-consistency read failed, using default store:', err && err.message)
    const store = getStore(STORE)
    return { store, saved: await store.get(key, { type: 'json' }) }
  }
}

async function handle(req, context) {
  if (req.method !== 'GET' && req.method !== 'PUT') return json({ error: 'Method not allowed.' }, 405)

  if (req.method === 'PUT') {
    const origin = req.headers.get('origin')
    if (origin && origin !== siteOrigin(req, context) && origin !== new URL(req.url).origin) {
      return json({ error: 'Request blocked.' }, 403)
    }
  }

  const user = await verifiedUser(req, context)
  if (!user) return json({ error: 'Sign in to sync your stats.' }, 401)

  const key = `user/${user.id}`
  const { store, saved: savedRaw } = await openStore(key)
  const saved = savedRaw || { days: {} }

  if (req.method === 'GET') return json({ days: saved.days || {}, practice: saved.practice || {} })

  const text = await req.text()
  if (text.length > 400000) return json({ error: 'Too much data.' }, 413)
  let body
  try { body = JSON.parse(text) } catch { return json({ error: 'Invalid data.' }, 400) }
  const days = mergeDays(saved.days, body && body.days)
  if (Object.keys(days).length > 5000) return json({ error: 'Too many days.' }, 413)
  const practice = mergePractice(saved.practice, body && body.practice)
  await store.setJSON(key, { days, practice, email: user.email, name: user.name, updatedAt: new Date().toISOString() })
  return json({ days, practice })
}

export default async (req, context) => {
  try {
    return await handle(req, context)
  } catch (err) {
    console.error('stats function failed:', err)
    const msg = String((err && (err.name ? err.name + ': ' : '') + err.message) || err).slice(0, 200)
    return json({ error: `Server error: ${msg}` }, 500)
  }
}

export const config = { path: '/api/stats' }
