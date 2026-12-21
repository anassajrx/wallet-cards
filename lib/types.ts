export type Program = {
  id: string;
  business_id: string;
  slug: string;
  name: string;
  kind: "stamps" | "points";
  goal: number;
  reward_text: string;
  card_color: string;
  text_color: string;
  stamp_icon: string;
  active: boolean;
  sticker_code: string | null;
};

export type Business = {
  id: string;
  name: string;
  slug: string;
  category: string;
  logo_url: string | null;
  brand_color: string;
  stamp_mode: "staff_scan" | "live_qr" | "sticker";
  sticker_cooldown_hours: number;
};

export type Card = {
  id: string;
  program_id: string;
  customer_id: string;
  public_token: string;
  balance: number;
  rewards_earned: number;
  rewards_redeemed: number;
  last_activity_at: string;
  lang?: "fr" | "ar"; // migration 0003
  google_object_id?: string | null;
};

export type CardView = Card & {
  customer: { first_name: string; phone: string | null };
  program: Program & { business: Business };
};

// Select string that returns a CardView row.
export const CARD_VIEW_SELECT =
  "*, customer:customers(first_name, phone), program:programs(*, business:businesses(*))";
