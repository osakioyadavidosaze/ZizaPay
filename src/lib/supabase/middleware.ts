import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  try {
    const envUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const url = envUrl && envUrl.includes("ameccmmnmpcdxcyjkmfl") ? envUrl : "https://ameccmmnmpcdxcyjkmfl.supabase.co";
    const key =
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      "sb_publishable_2XEPze5-U94y-AwD7ZXILA_we-Vh9RX";

    const supabase = createServerClient(url, key, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options as never)
          );
        },
      },
    });

    await supabase.auth.getUser();
  } catch (err) {
    console.error("Middleware session refresh skipped:", err);
  }

  return supabaseResponse;
}
