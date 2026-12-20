import { NextResponse } from "next/server";
import { staffClient } from "@/lib/supabase/server";

// Email confirmation link lands here (?code=...). Opens the session, then continues.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const nextRaw = url.searchParams.get("next") || "/staff";
  const next = nextRaw.startsWith("/staff") && !nextRaw.startsWith("//") ? nextRaw : "/staff";
  if (code) {
    const supabase = await staffClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
  }
  // Confirmed on another device, or link expired: log in normally.
  return NextResponse.redirect(new URL(`/staff/login?next=${encodeURIComponent(next)}&confirmed=1`, url.origin));
}
