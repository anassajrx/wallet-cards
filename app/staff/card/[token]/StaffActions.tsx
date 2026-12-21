"use client";

import { useActionState } from "react";
import { Icon } from "@/components/Icon";
import { useT } from "@/components/LangProvider";
import { addToCard, redeem, type ActionState } from "./actions";

export function StaffActions({ token, kind, rewardReady }: { token: string; kind: "stamps" | "points"; rewardReady: boolean }) {
  const t = useT();
  const [addState, addAction, adding] = useActionState<ActionState, FormData>(addToCard.bind(null, token), {});
  const [redState, redAction, redeeming] = useActionState<ActionState>(redeem.bind(null, token), {});
  return (
    <>
      {rewardReady && (
        <form action={redAction}>
          <button className="accent big" type="submit" disabled={redeeming}><Icon name="gift" />{t("Offrir la récompense")}</button>
        </form>
      )}
      <form action={addAction}>
        {kind === "points" ? (
          <>
            <label htmlFor="amount">{t("Points à ajouter")}</label>
            <input id="amount" name="amount" type="number" inputMode="numeric" min={1} max={1000} defaultValue={1} required />
          </>
        ) : (
          <input type="hidden" name="amount" value={1} />
        )}
        <button className="big" type="submit" disabled={adding}>{kind === "stamps" ? t("Ajouter 1 tampon") : t("Ajouter les points")}</button>
      </form>
      <div aria-live="polite">
        {addState.ok && <div className="ok">{addState.ok}</div>}
        {addState.error && <div className="error">{addState.error}</div>}
        {redState.ok && <div className="ok">{redState.ok}</div>}
        {redState.error && <div className="error">{redState.error}</div>}
      </div>
    </>
  );
}
