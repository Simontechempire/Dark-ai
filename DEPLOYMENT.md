# DARK AI deployment checklist

## 1. Supabase
1. Create a Supabase project.
2. Open SQL Editor and run `database/schema.sql`.
3. In Authentication settings, enable Email/Password.
4. Add the Vercel site URL to the allowed redirect URLs.

## 2. Render API
Create a Web Service from this repository:
- Root Directory: `backend`
- Build Command: `npm install`
- Start Command: `npm start`
- Node: 22 or newer

Add these environment variables in Render:
- `GROQ_API_KEY`
- `GEMINI_API_KEY`
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (backend only; never expose this in Vercel)
- `FRONTEND_URL` (your exact Vercel origin, e.g. https://your-app.vercel.app)
- Optional: `GROQ_MODEL`, `GEMINI_MODEL`

## 3. Vercel frontend
Import the same GitHub repository:
- Root Directory: `frontend`
- Framework: Vite
- Build Command: `npm run build`
- Output Directory: `dist`

Set:
- `VITE_API_URL` = Render service URL without trailing slash
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Redeploy after adding variables. Update Render's `FRONTEND_URL` after you know the Vercel domain.

## 4. Test
- Open the Render URL plus `/health`; it should return JSON with status `ok`.
- Open Vercel, register, confirm email if confirmation is enabled, and sign in.
- Test one short message with Groq and another with Gemini.

API keys are server-side only. Never commit local .env files.