"use client";

import { useActionState, useState } from "react";
import { LoyaltyCard } from "@/components/LoyaltyCard";
import type { CardView } from "@/lib/types";
import { saveCard, type EditState } from "./actions";

type Initial = {
  business_name: string; category: string; logo_url: string;
  name: string; kind: "stamps" | "points"; goal: number; reward_text: string;
  card_color: string; text_color: string; stamp_icon: string; reminder_days: number;
};

const CATEGORIES: [string, string][] = [
  ["cafe", "Café"], ["restaurant", "Restaurant"], ["salon", "Coiffure"], ["shop", "Magasin"],
  ["beauty", "Beauté / Spa"], ["gym", "Salle de sport"], ["other", "Autre"],
];

export function CardEditor({ programId, initial }: { programId: string; initial: Initial }) {
  const [state, action, pending] = useActionState<EditState, FormData>(saveCard.bind(null, programId), {});
  const [f, setF] = useState(initial);
  const set = (k: keyof Initial) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF({ ...f, [k]: e.target.type === "number" ? Number(e.target.value) : e.target.value });

  // Live preview with a sample customer halfway to the reward.
  const goal = Math.max(1, Number(f.goal) || 1);
  const preview = {
    id: "p", program_id: programId, customer_id: "c", public_token: "", rewards_earned: 0, rewards_redeemed: 0,
    last_activity_at: "", balance: Math.floor(goal / 2),
    customer: { first_name: "Sara", phone: null },
    program: {
      id: programId, business_id: "", slug: "", name: f.name || "Carte fidélité", kind: f.kind, goal, reward_text: f.reward_text,
      card_color: f.card_color, text_color: f.text_color, stamp_icon: f.stamp_icon || "★", active: true, sticker_code: null,
      business: { id: "", name: f.business_name || "Mon commerce", slug: "", category: f.category, logo_url: f.logo_url || null,
        brand_color: f.card_color, stamp_mode: "staff_scan", sticker_cooldown_hours: 4 },
    },
  } as CardView;

  return (
    <>
      <LoyaltyCard card={preview} />
      <form action={action} className="panel">
        <strong>Commerce</strong>
        <label htmlFor="business_name">Nom du commerce</label>
        <input id="business_name" name="business_name" value={f.business_name} onChange={set("business_name")} maxLength={60} required />
        <label htmlFor="category">Type</label>
        <select id="category" name="category" value={f.category} onChange={set("category")} style={{ width: "100%", padding: 12, fontSize: 16, borderRadius: 10 }}>
          {CATEGORIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <label htmlFor="logo_url">Logo (lien https vers une image, optionnel)</label>
        <input id="logo_url" name="logo_url" value={f.logo_url} onChange={set("logo_url")} placeholder="https://..." />

        <strong style={{ display: "block", marginTop: 20 }}>Carte</strong>
        <label htmlFor="name">Nom de la carte</label>
        <input id="name" name="name" value={f.name} onChange={set("name")} maxLength={40} required />
        <label htmlFor="kind">Type de récompense</label>
        <select id="kind" name="kind" value={f.kind} onChange={set("kind")} style={{ width: "100%", padding: 12, fontSize: 16, borderRadius: 10 }}>
          <option value="stamps">Tampons (ex : 10 visites = 1 récompense)</option>
          <option value="points">Points (ex : 1 point par dirham)</option>
        </select>
        <label htmlFor="goal">{f.kind === "stamps" ? "Tampons pour la récompense" : "Points pour la récompense"}</label>
        <input id="goal" name="goal" type="number" min={1} max={f.kind === "stamps" ? 20 : 100000} value={f.goal} onChange={set("goal")} required />
        <label htmlFor="reward_text">Récompense</label>
        <input id="reward_text" name="reward_text" value={f.reward_text} onChange={set("reward_text")} maxLength={80} placeholder="1 café offert" required />
        <div style={{ display: "flex", gap: 12 }}>
          <div style={{ flex: 1 }}>
            <label htmlFor="card_color">Couleur de la carte</label>
            <input id="card_color" name="card_color" type="color" value={f.card_color} onChange={set("card_color")} style={{ height: 48, padding: 4 }} />
          </div>
          <div style={{ flex: 1 }}>
            <label htmlFor="text_color">Couleur du texte</label>
            <input id="text_color" name="text_color" type="color" value={f.text_color} onChange={set("text_color")} style={{ height: 48, padding: 4 }} />
          </div>
        </div>
        <label htmlFor="stamp_icon">Icône du tampon (emoji)</label>
        <input id="stamp_icon" name="stamp_icon" value={f.stamp_icon} onChange={set("stamp_icon")} maxLength={4} placeholder="☕ ✂️ 🍕 ★" />
        <label htmlFor="reminder_days">Rappel aux clients absents après (jours, 0 = jamais)</label>
        <input id="reminder_days" name="reminder_days" type="number" min={0} max={365} value={f.reminder_days} onChange={set("reminder_days")} />
        <button type="submit" disabled={pending}>{pending ? "Enregistrement..." : "Enregistrer"}</button>
        {state.ok && <div className="ok">{state.ok}</div>}
        {state.error && <div className="error">{state.error}</div>}
      </form>
    </>
  );
}
