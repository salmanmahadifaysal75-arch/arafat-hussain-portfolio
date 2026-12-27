# Deploy steps (exact)

## 1. GitHub (blocker: connector cannot create repos — 403)
Create empty public repo: https://github.com/new?name=arafat-hussain-portfolio
(owner: salmanfaysal45-lab, no README/gitignore/license), then either:
- tell Muse "repo created" → Muse pushes via connector, or
- locally: git remote add origin https://github.com/salmanfaysal45-lab/arafat-hussain-portfolio.git && git push -u origin main

## 2. Firebase (optional; site works without it via localStorage)
1. https://console.firebase.google.com → Add project (e.g. arafat-hussain-studio)
2. Add Web app → copy config values into .env (see .env.example) / Vercel env vars
3. Build → Firestore Database → Create (production mode)
4. Firestore → Rules → paste firestore.rules → Publish
5. Authentication → Sign-in method → enable Anonymous
6. Rebuild/redeploy so VITE_FIREBASE_* values are baked in

## 3. Vercel
1. Connect Vercel in Muse (link in report) OR https://vercel.com/new
2. Import salmanfaysal45-lab/arafat-hussain-portfolio, preset Vite
3. Add VITE_FIREBASE_* env vars if Firebase was set up
4. Deploy → production URL
