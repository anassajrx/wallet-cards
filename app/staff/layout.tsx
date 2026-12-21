import type { Metadata } from "next";
import { TabBar } from "@/components/TabBar";
import { getT } from "@/lib/lang";

export async function generateMetadata(): Promise<Metadata> {
  const { lang, t } = await getT();
  return {
    title: t("Espace commerçant"),
    manifest: `/staff.webmanifest?l=${lang}`,
    appleWebApp: { capable: true, statusBarStyle: "default", title: t("Commerçant") },
  };
}

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  return <div className="staff">{children}<TabBar /></div>;
}
