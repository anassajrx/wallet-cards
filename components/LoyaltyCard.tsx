"use client";

import type { CardView } from "@/lib/types";
import { useT } from "./LangProvider";

export function LoyaltyCard({ card, hero = false }: { card: CardView; hero?: boolean }) {
  const t = useT();
  const p = card.program;
  const b = p.business;
  const ready = Math.floor(card.balance / p.goal);
  // A full card stays full until the reward is given; anything earned on top shows as "+n".
  const extra = ready ? card.balance % p.goal : 0;
  const progress = ready ? p.goal : card.balance;
  return (
    <div className={hero ? "lcard hero" : "lcard"} style={{ background: p.card_color, color: p.text_color }}>
      <div className="lcard-head">
        {b.logo_url ? <img src={b.logo_url} alt="" className="lcard-logo" /> : <div className="lcard-logo lcard-initial">{[...b.name][0]}</div>}
        <div>
          <div className="lcard-biz"><bdi>{b.name}</bdi></div>
          <div className="lcard-prog"><bdi>{t(p.name)}</bdi></div>
        </div>
      </div>

      {p.kind === "stamps" ? (
        <div className="stamps" role="img" aria-label={`${progress} / ${p.goal}`} style={{ gridTemplateColumns: `repeat(${Math.min(p.goal, 5)}, 1fr)` }}>
          {Array.from({ length: p.goal }).map((_, i) => (
            <div key={i} className={"stamp" + (i < progress ? " on" : "")} style={{ borderColor: p.text_color }}>
              {i < progress ? p.stamp_icon : ""}
            </div>
          ))}
        </div>
      ) : (
        <div className="points">
          <div className="points-num">{progress}<span> / {p.goal} {t("points")}</span></div>
          <div className="bar">
            <div style={{ width: `${(progress / p.goal) * 100}%`, background: p.text_color }} />
          </div>
        </div>
      )}

      <div className="lcard-foot">
        <bdi>{card.customer.first_name}</bdi>
        <span>{ready > 1 ? t("🎁 {n} récompenses prêtes", { n: ready }) : ready === 1 ? t("🎁 Récompense prête") : <bdi>{t(p.reward_text)}</bdi>}{extra > 0 && <> · <bdi dir="ltr">+{extra}</bdi></>}</span>
      </div>
    </div>
  );
}
