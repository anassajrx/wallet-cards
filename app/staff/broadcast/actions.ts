"use server";

import { getT } from "@/lib/lang";
import { requireStaff } from "@/lib/staff";
import { broadcastToBusiness } from "@/lib/push";

export type BroadcastState = { error?: string; ok?: string };

export async function sendBroadcast(_prev: BroadcastState, form: FormData): Promise<BroadcastState> {
  const { t } = await getT();
  const { memberships } = await requireStaff("/staff/broadcast");
  const businessId = String(form.get("business_id") || "");
  const title = String(form.get("title") || "").trim().slice(0, 60);
  const body = String(form.get("body") || "").trim().slice(0, 200);
  // Only a business this staff member belongs to.
  if (!memberships.some((m) => (m.business as unknown as { id: string }).id === businessId)) {
    return { error: t("Commerce non autorisé.") };
  }
  if (!title || !body) return { error: t("Ajoutez un titre et un message.") };
  const reached = await broadcastToBusiness(businessId, title, body);
  return { ok: t("Message envoyé. Clients atteints : {n}", { n: reached }) };
}
