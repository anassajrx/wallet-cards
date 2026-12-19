import "server-only";
import { redirect } from "next/navigation";
import { staffClient } from "@/lib/supabase/server";

// Returns the logged-in staff user and the businesses they belong to, or sends them to login.
export async function requireStaff(next?: string) {
  const supabase = await staffClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/staff/login${next ? `?next=${encodeURIComponent(next)}` : ""}`);
  const { data: memberships } = await supabase
    .from("staff").select("role, business:businesses(id, name, slug)").eq("user_id", user.id);
  return { supabase, user, memberships: memberships ?? [] };
}
