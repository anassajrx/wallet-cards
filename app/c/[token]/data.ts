import "server-only";
import { cache } from "react";
import { adminClient } from "@/lib/supabase/admin";
import { CARD_VIEW_SELECT, type CardView } from "@/lib/types";

export const getCardByToken = cache(async (token: string): Promise<CardView | null> => {
  if (!/^[a-f0-9]{36}$/.test(token)) return null;
  const { data } = await adminClient().from("cards").select(CARD_VIEW_SELECT).eq("public_token", token).maybeSingle();
  return (data as CardView | null) ?? null;
});
