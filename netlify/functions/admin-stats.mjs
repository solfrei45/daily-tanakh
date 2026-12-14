// GET /api/admin-stats -> every signed-in player's daily results. Site owner only.
import { getStore } from '@netlify/blobs'
import { verifiedUser, json } from '../../lib/auth.mjs'

// Identity user IDs allowed to see everyone's results (the site owner).
// An ID, not an email, so the repo doesn't publish anyone's address.
const ADMIN_IDS = ['df147064-454a-4841-a2da-9706a4a32b24']

export default async (req, context) => {
  try {
    if (req.method !== 'GET') return json({ error: 'Method not allowed.' }, 405)
    const user = await verifiedUser(req, context)
    if (!user) return json({ error: 'Sign in first.' }, 401)
    if (!ADMIN_IDS.includes(user.id)) return json({ error: 'This page is only for the site owner.' }, 403)

    const store = getStore('daily-tanakh-players')
    const { blobs } = await store.list({ prefix: 'user/' })
    const players = []
    for (let i = 0; i < blobs.length; i += 20) {
      const batch = await Promise.all(blobs.slice(i, i + 20).map(async b => {
        const v = await store.get(b.key, { type: 'json' }).catch(() => null)
        return v ? { email: v.email || null, name: v.name || null, updatedAt: v.updatedAt || null, days: v.days || {}, practice: v.practice || {} } : null
      }))
      players.push(...batch.filter(Boolean))
    }
    return json({ players, generatedAt: new Date().toISOString() })
  } catch (err) {
    console.error('admin-stats failed:', err)
    return json({ error: `Server error: ${String(err && err.message || err).slice(0, 200)}` }, 500)
  }
}

export const config = { path: '/api/admin-stats' }
