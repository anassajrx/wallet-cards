import Link from "next/link";
import { getT } from "@/lib/lang";
import { Icon } from "./Icon";
import { LangSwitch } from "./LangSwitch";

// App-style sticky header: optional back arrow, title, language switch.
export async function TopBar({ title, back, cardToken }: { title: string; back?: string; cardToken?: string }) {
  const { t } = await getT();
  return (
    <header className="topbar">
      {back && <Link className="iconbtn" href={back} aria-label={t("Retour")}><Icon name="back" /></Link>}
      <span className="topbar-title">{title}</span>
      <LangSwitch cardToken={cardToken} />
    </header>
  );
}
