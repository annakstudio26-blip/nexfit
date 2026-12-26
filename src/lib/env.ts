export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
const vercel = process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL; // set by Vercel, without the protocol
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || (vercel ? `https://${vercel}` : "http://localhost:3000")).replace(/\/$/, "");
export const GOOGLE_AUTH = process.env.NEXT_PUBLIC_GOOGLE_AUTH === "true";
export const isConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);
