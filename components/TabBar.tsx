"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./Icon";
import { useT } from "./LangProvider";

const HIDDEN = ["/staff/login", "/staff/onboarding", "/staff/admin", "/staff/suspended"];

// Bottom navigation of the staff app, thumb-reachable.
export function TabBar() {
  const t = useT();
  const path = usePathname();
  if (HIDDEN.some((p) => path.startsWith(p))) return null;
  const tabs: [string, IconName, string][] = [
    ["/staff", "home", t("Accueil")],
    ["/staff/qr", "qr", t("QR codes")],
    ["/staff/scan", "scan", t("Scanner")],
    ["/staff/broadcast", "bell", t("Messages")],
    ["/staff/settings", "settings", t("Réglages")],
  ];
  return (
    <nav className="tabs">
      {tabs.map(([href, icon, label]) => {
        const on = href === "/staff" ? path === href : path.startsWith(href) || (href === "/staff/qr" && path === "/staff/counter");
        return (
          <Link key={href} href={href} className={icon === "scan" ? "tab scan" : "tab"} aria-current={on ? "page" : undefined}>
            <span className="tab-icon"><Icon name={icon} size={icon === "scan" ? 28 : 24} /></span>{label}
          </Link>
        );
      })}
    </nav>
  );
}
