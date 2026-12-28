# Bonjour ! · private French study app

Built from the user's own copy of *Le nouveau taxi ! 1* (你好！法语 1). The textbook content is copyrighted and for
personal use: it is **not** in this repository. It lives in a private Supabase storage bucket that only signed-in users can read.

## Run locally (no accounts)
    npm install
    DATA_DIR=../data/book1 npm run content     # builds public/content/book1.json from the digitized lessons
    cp -r <audio folder> public/audio/book1    # optional; names like 001.mp3, lecon-01-vocabulaire.mp3
    npm run dev

## Carnet (daily notes)
One file per day, `YYYY-MM-DD.json`: `{ title, words[], sentences[], grammar[] }` (fields: see `src/components/Notebook.tsx`).
    node scripts/notes.mjs ../data/notes                                # local
    SITE_PASSWORD=… node scripts/notes.mjs ../data/notes <gh-pages checkout>   # encrypts c/notes.bin; commit and push it

## Production
1. Supabase: new project → SQL editor → run `supabase/schema.sql`.
   Authentication → Providers → Email: turn **off** "Allow new users to sign up". Add the two users under Authentication → Users.
2. Upload content: `SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… node scripts/upload.mjs <audio folder>`
3. Host the static build (Cloudflare Pages or Vercel), build command `npm run build`, output `dist`,
   env vars `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Point your domain (CNAME) at it.
