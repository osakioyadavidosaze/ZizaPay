import { createServerClient } from "@supabase/ssr";
import type { CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();
  const envUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const url = envUrl && envUrl.includes("ameccmmnmpcdxcyjkmfl") ? envUrl : "https://ameccmmnmpcdxcyjkmfl.supabase.co";
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    "sb_publishable_2XEPze5-U94y-AwD7ZXILA_we-Vh9RX";

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }>) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Server Component ignores cookie writes when middleware refreshes session
        }
      },
    },
  });
}
