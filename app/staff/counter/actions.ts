"use server";

import { getT } from "@/lib/lang";
import { staffClient } from "@/lib/supabase/server";
import { appUrl } from "@/lib/env";

// New one-time code for the counter screen (valid ~45 s). Checked in the DB: caller must be staff.
export async function newCounterCode(programId: string, amount: number) {
  const { t } = await getT();
  const supabase = await staffClient();
  const { data, error } = await supabase.rpc("create_stamp_code", { p_program: programId, p_amount: amount });
  if (error || !data) return { error: t("Impossible de créer le code.") };
  return { url: `${appUrl()}/s/${(data as { code: string }).code}` };
}

// How many live codes were used in the last few minutes (to show a "stamp added" tick).
export async function usedSince(programId: string, sinceIso: string) {
  const supabase = await staffClient();
  const { count } = await supabase.from("stamp_events").select("id, card:cards!inner(program_id)", { count: "exact", head: true })
    .eq("kind", "self").eq("card.program_id", programId).gt("created_at", sinceIso);
  return count ?? 0;
}
