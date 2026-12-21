"use client";

import { Icon } from "./Icon";
import { useT } from "./LangProvider";

export function PrintButton() {
  const t = useT();
  return <button type="button" className="secondary noprint" onClick={() => window.print()}><Icon name="print" size={20} />{t("Imprimer ou enregistrer en PDF")}</button>;
}
