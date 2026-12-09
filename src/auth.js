import { oauthLogin, handleAuthCallback, getUser, logout, onAuthChange, refreshSession } from '@netlify/identity'
window.DTAuth = { oauthLogin, handleAuthCallback, getUser, logout, onAuthChange, refreshSession }
document.dispatchEvent(new Event('dtauth-ready'))
