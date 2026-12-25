# DARK AI deployment

## Required API keys
Only three API keys are required:
- GROQ_API_KEY
- GEMINI_API_KEY
- SUPABASE_ANON_KEY (the Supabase publishable/anon key)

The Supabase project URL is already configured from this project's Supabase instance. The anon key is used with each signed-in user's access token, so database access is protected by the SQL schema's Row Level Security policies. No service-role key is required or used.

## 1. Supabase database
The database tables and RLS policies must exist before chat history can be saved. Open the Supabase SQL Editor and run the contents of `database/schema.sql` once. Enable Email/Password authentication and add your Vercel URL to Authentication URL settings.

## 2. Render backend
Create a Web Service from this repository:
- Root Directory: `backend`
- Build Command: `npm install`
- Start Command: `npm start`
- Node: 22 or newer

Add these environment variables:
- `GROQ_API_KEY`
- `GEMINI_API_KEY`
- `SUPABASE_ANON_KEY`
- `FRONTEND_URL` (your exact Vercel origin)

Optional model overrides:
- `GROQ_MODEL=openai/gpt-oss-120b`
- `GEMINI_MODEL=gemini-2.5-flash`

## 3. Vercel frontend
Import this repository:
- Root Directory: `frontend`
- Framework: Vite
- Build Command: `npm run build`
- Output Directory: `dist`

Set:
- `VITE_API_URL` = Render service URL without trailing slash
- `VITE_SUPABASE_URL` = `https://putppoycmtvuxdurbfrfn.supabase.co`
- `VITE_SUPABASE_ANON_KEY` = same Supabase publishable/anon key

Redeploy after setting variables. Update Render's `FRONTEND_URL` to the final Vercel domain.

## 4. Test
- Open the Render URL plus `/health`; it should return JSON with status `ok`.
- Register and sign in on the Vercel site.
- Test one short message with Groq and another with Gemini.

Never put Groq/Gemini keys in frontend variables or commit them to GitHub.
