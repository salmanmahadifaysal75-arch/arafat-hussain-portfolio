# Arafat Hussain Studio — Creative Portfolio + CMS

Vite + React portfolio with built-in CMS admin (`/admin` route in-app).

## Run locally
```bash
npm install
npm run dev
```

## Build
```bash
npm run build   # output: dist/
```

## CMS data
- Default: localStorage fallback (`arafat-cms-v1`) — no backend needed.
- Optional Firebase Firestore sync: copy `.env.example` to `.env` and fill
  `VITE_FIREBASE_*` values from your Firebase project, then rebuild.
  Firestore rules template: `firestore.rules`. `firebase.json` included.

## Deploy (Vercel)
Import this GitHub repo in Vercel (framework preset: Vite), or run
`vercel --prod`. `vercel.json` handles SPA rewrites.
