// Small browser bundle that exposes Netlify Identity to the game as window.DTAuth.
import { oauthLogin, handleAuthCallback, getUser, logout, onAuthChange } from '@netlify/identity'

window.DTAuth = { oauthLogin, handleAuthCallback, getUser, logout, onAuthChange }
document.dispatchEvent(new Event('dtauth-ready'))
