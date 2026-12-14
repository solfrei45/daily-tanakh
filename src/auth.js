import { oauthLogin, handleAuthCallback, getUser, logout, onAuthChange, refreshSession } from '@netlify/identity'

// Keep players signed in between visits.
// @netlify/identity stores the session in two cookies (nf_jwt, nf_refresh) that are
// "session cookies", so the browser deletes them when it closes, and it then treats
// the player as signed out even though a refresh token is still saved. We make the
// cookies last a year, and if they've gone missing we restore them from the copy of
// the session the library keeps in localStorage. The access token itself is
// refreshed automatically, so an old one is fine to restore.
const YEAR = 60 * 60 * 24 * 365
const readCookie = (name) => {
  const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'))
  return m ? m[1] : null
}
const writeCookie = (name, value) => {
  document.cookie = `${name}=${value}; path=/; max-age=${YEAR}; secure; samesite=lax`
}
function persistCookies() {
  const jwt = readCookie('nf_jwt')
  const refresh = readCookie('nf_refresh')
  if (jwt) writeCookie('nf_jwt', jwt)
  if (refresh) writeCookie('nf_refresh', refresh)
}
function restoreCookies() {
  if (readCookie('nf_jwt')) return
  try {
    const saved = JSON.parse(localStorage.getItem('gotrue.user') || 'null')
    const t = saved && saved.token
    if (t && t.access_token && t.refresh_token) {
      writeCookie('nf_jwt', encodeURIComponent(t.access_token))
      writeCookie('nf_refresh', encodeURIComponent(t.refresh_token))
    }
  } catch (e) {}
}

async function getUserKeepingSession() {
  restoreCookies()
  const user = await getUser()
  if (user) {
    // Refresh right away if the restored token has expired, then keep the cookies.
    try { await refreshSession() } catch (e) {}
    persistCookies()
  }
  return user
}
async function handleAuthCallbackKeepingSession() {
  const result = await handleAuthCallback()
  persistCookies()
  return result
}
async function refreshSessionKeepingSession() {
  const jwt = await refreshSession()
  persistCookies()
  return jwt
}
// Token refreshes rewrite the cookies as session cookies; make them last again.
onAuthChange((event) => { if (event !== 'logout') persistCookies() })

async function logoutEverywhere() {
  try { await logout() } finally {
    try { localStorage.removeItem('gotrue.user') } catch (e) {}
    document.cookie = 'nf_jwt=; path=/; max-age=0; secure; samesite=lax'
    document.cookie = 'nf_refresh=; path=/; max-age=0; secure; samesite=lax'
  }
}

window.DTAuth = {
  oauthLogin,
  handleAuthCallback: handleAuthCallbackKeepingSession,
  getUser: getUserKeepingSession,
  logout: logoutEverywhere,
  onAuthChange,
  refreshSession: refreshSessionKeepingSession,
}
document.dispatchEvent(new Event('dtauth-ready'))
