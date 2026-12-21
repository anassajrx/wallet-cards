"use server";

import { getT } from "@/lib/lang";
import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/staff";
import { adminClient } from "@/lib/supabase/admin";

export type SettingsState = { ok?: string; error?: string };

async function requireOwner(businessId: string) {
  const { memberships } = await requireStaff("/staff/settings");
  return memberships.some((m) => m.role === "owner" && (m.business as unknown as { id: string }).id === businessId);
}

export async function saveStampMode(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  const { t } = await getT();
  const businessId = String(form.get("business_id") || "");
  const mode = String(form.get("stamp_mode") || "");
  const hours = Math.floor(Number(form.get("cooldown") || 4));
  if (!(await requireOwner(businessId))) return { error: t("Seul le propriétaire peut changer ce réglage.") };
  if (!["staff_scan", "live_qr", "sticker"].includes(mode)) return { error: t("Mode invalide.") };
  if (!(hours >= 1 && hours <= 720)) return { error: t("Délai entre 1 et 720 heures.") };
  const { error } = await adminClient().from("businesses")
    .update({ stamp_mode: mode, sticker_cooldown_hours: hours }).eq("id", businessId);
  if (error) return { error: t("Erreur, réessayez.") };
  revalidatePath("/staff/settings");
  return { ok: t("Enregistré ✓") };
}

// New sticker QR: the old printed sticker stops working.
export async function regenerateSticker(businessId: string, programId: string) {
  if (!(await requireOwner(businessId))) return;
  const code = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
  await adminClient().from("programs").update({ sticker_code: code }).eq("id", programId).eq("business_id", businessId);
  revalidatePath("/staff/settings");
}
