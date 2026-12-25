import { createClient } from "@supabase/supabase-js";

// The public anon/publishable key is safe to use with RLS.
// Every database request carries the signed-in user's access token.
const url = process.env.SUPABASE_URL || "https://putppoycmtvuxdurbfrfn.supabase.co";
const anonKey = process.env.SUPABASE_ANON_KEY;

export function databaseForUser(accessToken) {
  if (!url || !anonKey) return null;
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } }
  });
}

export async function requireUser(req, res, next) {
  try {
    const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    if (!token || !anonKey) {
      return res.status(401).json({ error: "Please sign in to continue." });
    }

    const auth = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    const { data, error } = await auth.auth.getUser(token);
    if (error || !data.user) {
      return res.status(401).json({ error: "Your session is invalid. Sign in again." });
    }

    req.user = data.user;
    req.db = databaseForUser(token);
    return next();
  } catch {
    return res.status(401).json({ error: "Authentication failed." });
  }
}
