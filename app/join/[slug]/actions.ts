"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminClient } from "@/lib/supabase/admin";

export type JoinState = { error?: string };

export async function joinProgram(slug: string, _prev: JoinState, form: FormData): Promise<JoinState> {
  const firstName = String(form.get("first_name") || "").trim().slice(0, 60);
  const phone = String(form.get("phone") || "").replace(/[^\d+]/g, "").slice(0, 20) || null;
  if (!firstName) return { error: "Indiquez votre prénom." };

  const db = adminClient();
  const { data: program } = await db.from("programs").select("id, active").eq("slug", slug).maybeSingle();
  if (!program || !program.active) return { error: "Ce programme n'existe pas." };

  const { data: customer, error: e1 } = await db
    .from("customers").insert({ first_name: firstName, phone }).select("id").single();
  if (e1 || !customer) return { error: "Erreur, réessayez." };

  const { data: card, error: e2 } = await db
    .from("cards").insert({ program_id: program.id, customer_id: customer.id }).select("public_token").single();
  if (e2 || !card) return { error: "Erreur, réessayez." };

  // Remember the card on this device so scanning the join QR again opens the same card.
  (await cookies()).set(`card_${slug}`, card.public_token, {
    httpOnly: true, sameSite: "lax", secure: true, maxAge: 60 * 60 * 24 * 365 * 2, path: "/",
  });
  redirect(`/c/${card.public_token}`);
}
