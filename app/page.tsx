import Link from "next/link";
import { Icon, type IconName } from "@/components/Icon";
import { LoyaltyCard } from "@/components/LoyaltyCard";
import { TopBar } from "@/components/TopBar";
import { getT } from "@/lib/lang";
import type { CardView } from "@/lib/types";

export default async function Home() {
  const { t } = await getT();
  const demo = {
    balance: 6, customer: { first_name: "Sara", phone: null },
    program: { name: "Carte fidélité", kind: "stamps", goal: 10, reward_text: t("1 café offert"), card_color: "#1b1d20", text_color: "#ffffff", stamp_icon: "☕",
      business: { name: t("Café des Arts"), logo_url: null } },
  } as unknown as CardView;
  const features: [IconName, string, string][] = [
    ["phone", t("Sur l'écran d'accueil"), t("Le client scanne votre QR code et ajoute sa carte à son téléphone, iPhone ou Android.")],
    ["scan", t("Un scan, un tampon"), t("Ajoutez des tampons ou des points avec votre téléphone, sans matériel.")],
    ["bell", t("Des clients prévenus"), t("Récompense prête, offre du jour, rappel : le message arrive sur leur téléphone.")],
  ];
  return (
    <main className="landing" style={{ paddingBottom: 0 }}>
      <TopBar title={t("Carte fidélité")} />
      <h1>{t("La carte qui fait")} <em>{t("revenir")}</em> {t("vos clients")}</h1>
      <p className="lead">{t("Pour café, restaurant, coiffure, magasin… Une carte de fidélité sur le téléphone, sans application à télécharger.")}</p>
      <Link className="btn accent" href="/signup">{t("Créer ma carte")}</Link>
      <Link className="btn secondary" href="/staff">{t("Espace commerçant")}</Link>
      <div className="stage"><LoyaltyCard card={demo} hero /></div>
      <section className="band">
        <h2>{t("Simple pour vous, simple pour eux")}</h2>
        {features.map(([icon, title, text]) => (
          <div className="panel" key={icon}>
            <span className="tile"><Icon name={icon} /></span>
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
