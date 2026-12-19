import type { CardView } from "@/lib/types";

export function LoyaltyCard({ card }: { card: CardView }) {
  const p = card.program;
  const b = p.business;
  const progress = card.balance % p.goal;
  const ready = Math.floor(card.balance / p.goal);
  return (
    <div className="lcard" style={{ background: p.card_color, color: p.text_color }}>
      <div className="lcard-head">
        {b.logo_url ? <img src={b.logo_url} alt="" className="lcard-logo" /> : <div className="lcard-logo lcard-initial">{b.name[0]}</div>}
        <div>
          <div className="lcard-biz">{b.name}</div>
          <div className="lcard-prog">{p.name}</div>
        </div>
      </div>

      {p.kind === "stamps" ? (
        <div className="stamps" style={{ gridTemplateColumns: `repeat(${Math.min(p.goal, 5)}, 1fr)` }}>
          {Array.from({ length: p.goal }).map((_, i) => (
            <div key={i} className={"stamp" + (i < progress ? " on" : "")} style={{ borderColor: p.text_color }}>
              {i < progress ? p.stamp_icon : ""}
            </div>
          ))}
        </div>
      ) : (
        <div className="points">
          <div className="points-num">{progress}<span> / {p.goal} pts</span></div>
          <div className="bar" style={{ borderColor: p.text_color }}>
            <div style={{ width: `${(progress / p.goal) * 100}%`, background: p.text_color }} />
          </div>
        </div>
      )}

      <div className="lcard-foot">
        <span>{card.customer.first_name}</span>
        <span>{ready > 0 ? `🎁 ${ready} récompense${ready > 1 ? "s" : ""} prête${ready > 1 ? "s" : ""}` : `Récompense : ${p.reward_text}`}</span>
      </div>
    </div>
  );
}
