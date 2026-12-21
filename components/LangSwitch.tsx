"use client";

import { useTransition } from "react";
import { setLang } from "@/lib/setLang";
import { useLang } from "./LangProvider";

export function LangSwitch({ cardToken }: { cardToken?: string }) {
  const lang = useLang();
  const [pending, start] = useTransition();
  const other = lang === "fr" ? "ar" : "fr";
  return (
    <button type="button" className="lang" lang={other} disabled={pending}
      onClick={() => start(async () => { await setLang(other, cardToken); window.location.reload(); })}>
      {other === "ar" ? "العربية" : "Français"}
    </button>
  );
}
