import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  const envUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const url = envUrl && envUrl.includes("ameccmmnmpcdxcyjkmfl") ? envUrl : "https://ameccmmnmpcdxcyjkmfl.supabase.co";
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    "sb_publishable_2XEPze5-U94y-AwD7ZXILA_we-Vh9RX";

  return createBrowserClient(url, key);
}
