# Ratna's Junior Picnic Online

An interactive 2.5D web board game modeled after the classic Indian board game **Ratna's Junior Picnic**, featuring a Funky Comic Neubrutalist Richup.io-inspired 3-column layout, Ludo-style clickable glossy marbles, 3D tumbling cube dice, procedural Web Audio sound effects, and a 100% free local + Firebase Realtime Database multiplayer stack.

---

## Features

- **Authentic 47-Tile Picnic Trail:** Maps every square from `Tile 0: HOME (Start)` through the Blue Highway, Green Resort Loop, Pink Beach Strip, Purple Race & Poker Strip, Upper Bank & Fred's Garage, Top-Left Casino & Poker Club, and `Tile 46: HOME Finish (+₹300)`.
- **7 Interactive 3D Floating Landmarks:** Casino Club, Picnic Bank, Picnic Cruiser, Mega Burger, Airport Express, Highway Cow, and Sweet Home — click any prop for spring animation and rule tips.
- **Ludo-Style Clickable Marbles:** Roll the 3D cube die (or press `Spacebar`), then click your glowing marble to watch it hop space-by-space (`220ms/tile`) with Web Audio sound effects.
- **Permanently Bundled Game Board:** Embeds the authentic illustrated board artwork directly via `src/assets/picnic-board.png` (with backup at `public/board.png`) so Vite bundles and optimizes it automatically into `dist/`.
- **3 Game Modes:**
  1. **Solo vs. Smart AI Bots** (100% offline-capable, auto-saved to `localStorage` under `picnic_save_v1`)
  2. **Pass & Play** (2–4 players sharing one screen)
  3. **Online Multiplayer** (4-letter room codes + `?room=XXXX` invite links powered by Firebase Spark Free Plan)

---

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

---

## Optional: Enable Online Multiplayer (Firebase Spark Free Plan)

The app works out-of-the-box in **Solo vs Bots** and **Pass & Play** modes with zero configuration. To enable **Online Rooms**:

1. Create a free project in the [Firebase Console](https://console.firebase.google.com/).
2. Enable **Authentication → Anonymous**.
3. Create a **Realtime Database** (Spark free tier).
4. Copy `.env.example` to `.env` and fill in your `VITE_FIREBASE_*` keys:

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_DATABASE_URL=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

---

## 1-Click Free Deployment

### Deploy Automatically to GitHub Pages (`*.github.io`)
This repository includes [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) for zero-cost automated deployment on every push to `main`:
1. Push this repository to GitHub (default branch `main`).
2. In your GitHub repo, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. *(Optional for Online Multiplayer)* Add your `VITE_FIREBASE_*` keys under **Settings → Secrets and variables → Actions**.
4. Every push to `main` (or manual workflow run) automatically builds `dist/` with the dynamic `/<repo-name>/` base path and publishes to `https://<username>.github.io/<repo-name>/`.

### Deploy to Vercel (Free Tier)
1. Push this repo to GitHub/GitLab/Bitbucket.
2. Import the repository at [vercel.com/new](https://vercel.com/new) — `vercel.json` handles SPA rewrites automatically.
3. Add optional `VITE_FIREBASE_*` environment variables if using Online Mode and click **Deploy**.

### Deploy to Cloudflare Pages / Netlify (Free Tier)
- **Cloudflare Pages:** Connect repo → Framework preset `Vite` → Build command `npm run build` → Output directory `dist`.
- **Netlify:** Connect repo → `netlify.toml` is preconfigured with `npm run build`, publish `dist`, and SPA fallback redirects.
