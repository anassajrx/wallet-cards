import type { Metadata } from "next";
import { SubmitButton } from "@/components/SubmitButton";
import { TabBar } from "@/components/TabBar";
import { getT } from "@/lib/lang";
import { viewedBusiness } from "@/lib/staff";
import { closeBusiness } from "./admin/actions";

export async function generateMetadata(): Promise<Metadata> {
  const { lang, t } = await getT();
  return {
    title: t("Espace commerçant"),
    manifest: `/staff.webmanifest?l=${lang}`,
    appleWebApp: { capable: true, statusBarStyle: "default", title: t("Commerçant") },
  };
}

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const viewed = await viewedBusiness();
  const { t } = await getT();
  return (
    <div className="staff">
      {viewed && (
        <form action={closeBusiness} className="viewing">
          <span>{t("Super admin : {name}", { name: viewed.name })}</span>
          <SubmitButton>{t("Quitter")}</SubmitButton>
        </form>
      )}
      {children}
      <TabBar />
    </div>
  );
}
