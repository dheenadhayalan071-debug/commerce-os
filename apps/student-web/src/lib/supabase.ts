import { createBrowserClient } from "@supabase/ssr";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://hzyotjmjgnwvtkkzhycq.supabase.co";
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh6eW90am1qZ253dnRra3poeWNxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzMDQ2NzQsImV4cCI6MjExMTg4MDY3NH0.bDuQ7MdrKEjdP_PiCvoS0_oxzJ4q6WxOK-HT6sH-CYQ";

/**
 * Browser client backed by cookies (`@supabase/ssr`) rather than localStorage.
 * Cookies are what let `middleware.ts` see the session and gate the shell before
 * a single authenticated component renders.
 *
 * The anon key is a public identifier: every query it makes is subject to RLS.
 */
export const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey);
