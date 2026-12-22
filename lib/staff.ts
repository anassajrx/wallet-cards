import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { adminClient } from "@/lib/supabase/admin";
import { staffClient } from "@/lib/supabase/server";

export const VIEW_COOKIE = "admin_business"; // business a super admin is currently managing

type Biz = { id: string; name: string; slug: string; suspended?: boolean };
type Membership = { role: "owner" | "staff"; business: Biz };

// getClaims checks the session's signature here instead of asking Supabase on every page (much faster).
// Business access and roles are still read from the database each time.
const currentUser = cache(async () => {
  const { data } = await (await staffClient()).auth.getClaims();
  return data ? { id: data.claims.sub, email: data.claims.email } : null;
});

// Super admins are listed in platform_admins, filled only from the Supabase SQL Editor (migration 0004).
export const isPlatformAdmin = cache(async (userId: string) => {
  const { data } = await adminClient().from("platform_admins").select("user_id").eq("user_id", userId).maybeSingle();
  return Boolean(data);
});

// The business a super admin has opened, or null. Safe to call on any page.
export const viewedBusiness = cache(async (): Promise<Biz | null> => {
  const id = (await cookies()).get(VIEW_COOKIE)?.value;
  if (!id || !/^[0-9a-f-]{36}$/.test(id)) return null;
  const user = await currentUser();
  if (!user || !(await isPlatformAdmin(user.id))) return null;
  const { data } = await adminClient().from("businesses").select("*").eq("id", id).maybeSingle();
  return data as Biz | null;
});

// Returns the logged-in staff user and the businesses they can manage, or sends them to login.
// A super admin who opened a business acts as its owner, on that business only.
export async function requireStaff(next?: string) {
  const user = await currentUser();
  if (!user) redirect(`/staff/login${next ? `?next=${encodeURIComponent(next)}` : ""}`);
  const supabase = await staffClient();
  const viewed = await viewedBusiness();
  if (viewed) return { supabase, user, memberships: [{ role: "owner", business: viewed }] as Membership[] };

  // user.id is verified above; read with the server key so suspended businesses are seen too.
  const { data } = await adminClient().from("staff").select("role, business:businesses(*)").eq("user_id", user.id);
  const all = (data ?? []) as unknown as Membership[];
  const memberships = all.filter((m) => !m.business.suspended);
  if (all.length && !memberships.length && !(await isPlatformAdmin(user.id))) redirect("/staff/suspended");
  return { supabase, user, memberships };
}

// Every super admin page and action starts with this. Others get a plain 404.
export async function requirePlatformAdmin(next = "/staff/admin") {
  const user = await currentUser();
  if (!user) redirect(`/staff/login?next=${encodeURIComponent(next)}`);
  if (!(await isPlatformAdmin(user.id))) notFound();
  return { user, db: adminClient() };
}
