"use client";

import { useActionState } from "react";
import { addToCard, redeem, type ActionState } from "./actions";

export function StaffActions({ token, kind, rewardReady }: { token: string; kind: "stamps" | "points"; rewardReady: boolean }) {
  const [addState, addAction, adding] = useActionState<ActionState, FormData>(addToCard.bind(null, token), {});
  const [redState, redAction, redeeming] = useActionState<ActionState>(redeem.bind(null, token), {});
  return (
    <div className="panel">
      <form action={addAction}>
        {kind === "points" ? (
          <>
            <label htmlFor="amount">Points à ajouter</label>
            <input id="amount" name="amount" type="number" inputMode="numeric" min={1} max={1000} defaultValue={1} required />
          </>
        ) : (
          <input type="hidden" name="amount" value={1} />
        )}
        <button type="submit" disabled={adding}>{kind === "stamps" ? "+1 tampon" : "Ajouter les points"}</button>
      </form>
      {addState.ok && <div className="ok">{addState.ok}</div>}
      {addState.error && <div className="error">{addState.error}</div>}

      {rewardReady && (
        <form action={redAction}>
          <button className="accent" type="submit" disabled={redeeming}>Offrir la récompense</button>
        </form>
      )}
      {redState.ok && <div className="ok">{redState.ok}</div>}
      {redState.error && <div className="error">{redState.error}</div>}
    </div>
  );
}
