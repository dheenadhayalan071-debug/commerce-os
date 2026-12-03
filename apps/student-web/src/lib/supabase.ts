import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://hzyotjmjgnwvtkkzhycq.supabase.co";
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh6eW90am1qZ253dnRra3poeWNxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzMDQ2NzQsImV4cCI6MjExMTg4MDY3NH0.bDuQ7MdrKEjdP_PiCvoS0_oxzJ4q6WxOK-HT6sH-CYQ";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
