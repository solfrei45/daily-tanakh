# Daily Tanakh

A daily Tanakh character guessing game, with optional Google sign-in so players' stats sync across devices.

- `public/index.html` is the game.
- `src/auth.js` is bundled into `public/auth.js` at build time (Netlify Identity in the browser).
- `netlify/functions/stats.mjs` saves each signed-in player's daily history (Netlify Blobs).
- `lib/merge.mjs` combines a player's history from different devices.

Netlify builds with `npm run build` and publishes `public/`.
In Netlify: enable Identity, turn on Google under Registration > External providers.
