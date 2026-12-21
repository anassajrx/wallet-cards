"use server";

import { cookies } from "next/headers";
import { adminClient } from "@/lib/supabase/admin";
import { isLang, LANG_COOKIE } from "./i18n";

// Remembers the language on this device and, on a card page, on the card (for push notifications).
export async function setLang(lang: string, cardToken?: string) {
  if (!isLang(lang)) return;
  (await cookies()).set(LANG_COOKIE, lang, { sameSite: "lax", maxAge: 60 * 60 * 24 * 365, path: "/" });
  if (cardToken && /^[a-f0-9]{36}$/.test(cardToken)) {
    await adminClient().from("cards").update({ lang }).eq("public_token", cardToken);
  }
}
