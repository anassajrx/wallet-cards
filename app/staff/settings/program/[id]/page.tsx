import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/staff";
import { adminClient } from "@/lib/supabase/admin";
import { TopBar } from "@/components/TopBar";
import { getT } from "@/lib/lang";
import { CardEditor } from "./CardEditor";

export const dynamic = "force-dynamic";

export default async function EditCardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { t } = await getT();
  const { memberships } = await requireStaff(`/staff/settings/program/${id}`);
  const { data: p } = await adminClient().from("programs").select("*, business:businesses(*)").eq("id", id).maybeSingle();
  if (!p || !memberships.some((m) => m.role === "owner" && (m.business as unknown as { id: string }).id === p.business_id)) notFound();
  return (
    <main>
      <TopBar title={t("Ma carte")} back="/staff/settings" />
      <CardEditor programId={id} initial={{
        business_name: p.business.name, category: p.business.category, logo_url: p.business.logo_url ?? "",
        name: p.name, kind: p.kind, goal: p.goal, reward_text: p.reward_text, card_color: p.card_color,
        text_color: p.text_color, stamp_icon: p.stamp_icon, reminder_days: p.reminder_days,
      }} />
    </main>
  );
}
