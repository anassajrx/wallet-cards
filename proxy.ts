import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isLang, LANG_COOKIE } from "@/lib/i18n";

// 1) First launch from the Home Screen: iPhone gives the installed app empty cookies, so its start URL
//    carries ?l0=<lang> and we restore the language here (only if none is chosen yet).
// 2) Sends logged-out visitors to the login page and keeps the staff Supabase session fresh (Next 16 "proxy", formerly middleware).
export async function proxy(request: NextRequest) {
  const l0 = request.nextUrl.searchParams.get("l0");
  const lang = isLang(l0) && !request.cookies.has(LANG_COOKIE) ? l0 : null;
  if (lang) request.cookies.set(LANG_COOKIE, lang);

  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && key && /^\/staff(\/|$)/.test(request.nextUrl.pathname)) {
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    });
    // Verified locally; only calls Supabase when the session must be renewed.
    const { data } = await supabase.auth.getClaims();
    if (!data && !/^\/staff\/(login|suspended)/.test(request.nextUrl.pathname)) {
      const login = new URL("/staff/login", request.url);
      login.searchParams.set("next", request.nextUrl.pathname);
      const go = NextResponse.redirect(login);
      if (lang) go.cookies.set(LANG_COOKIE, lang, { sameSite: "lax", maxAge: 60 * 60 * 24 * 365, path: "/" });
      return go;
    }
  }
  if (lang) response.cookies.set(LANG_COOKIE, lang, { sameSite: "lax", maxAge: 60 * 60 * 24 * 365, path: "/" });
  return response;
}

export const config = { matcher: ["/staff/:path*", "/c/:path*"] };
