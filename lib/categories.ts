// French labels; show them with t().
export const CATEGORY_LABELS: Record<string, string> = {
  cafe: "Café", restaurant: "Restaurant", salon: "Coiffure", shop: "Magasin",
  beauty: "Beauté / Spa", gym: "Salle de sport", other: "Autre",
};

// Starting card for a new business, by category (the owner edits it afterwards).
export const CATEGORY_DEFAULTS: Record<string, { kind: "stamps" | "points"; goal: number; reward: string; icon: string; color: string }> = {
  cafe: { kind: "stamps", goal: 10, reward: "1 café offert", icon: "☕", color: "#6b4226" },
  restaurant: { kind: "stamps", goal: 8, reward: "1 dessert offert", icon: "🍽️", color: "#7c2d12" },
  salon: { kind: "stamps", goal: 8, reward: "1 coupe offerte", icon: "✂️", color: "#1f2937" },
  shop: { kind: "points", goal: 500, reward: "50 DH de réduction", icon: "★", color: "#1e3a8a" },
  beauty: { kind: "stamps", goal: 8, reward: "1 soin offert", icon: "💅", color: "#9d174d" },
  gym: { kind: "stamps", goal: 10, reward: "1 séance offerte", icon: "💪", color: "#14532d" },
  other: { kind: "stamps", goal: 10, reward: "1 cadeau offert", icon: "★", color: "#1f2937" },
};
