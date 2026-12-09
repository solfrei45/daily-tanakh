// Temporary diagnostic: identity + blobs step by step.
import { getUser } from '@netlify/identity'
import { getStore } from '@netlify/blobs'
export default async () => {
  const out = {}
  try { const u = await getUser(); out.user = u ? { id: !!u.id, email: !!u.email } : null } catch (e) { out.userErr = String(e && e.stack || e).slice(0, 500) }
  try { const s = getStore({ name: 'daily-tanakh-players' }); out.blobGet = (await s.get('diag/none')) === null } catch (e) { out.blobErr = String(e && e.stack || e).slice(0, 500) }
  return Response.json(out, { headers: { 'cache-control': 'no-store' } })
}
export const config = { path: '/api/debug-user' }
