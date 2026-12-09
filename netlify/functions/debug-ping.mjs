// Temporary diagnostic: no imports at all.
export default async (req, context) => {
  let info = {}
  try {
    info = {
      ok: true,
      hasCookie: /nf_jwt=/.test(req.headers.get('cookie') || ''),
      cookieLen: (req.headers.get('cookie') || '').length,
      contextKeys: context ? Object.keys(context) : null,
      netlifyGlobal: typeof globalThis.Netlify,
      identityCtx: globalThis.netlifyIdentityContext ? Object.keys(globalThis.netlifyIdentityContext) : null,
      node: process.version,
    }
  } catch (e) { info = { ok: false, err: String(e) } }
  return Response.json(info, { headers: { 'cache-control': 'no-store' } })
}
export const config = { path: '/api/debug-ping' }
