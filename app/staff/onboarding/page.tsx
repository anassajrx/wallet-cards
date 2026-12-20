import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/staff";
import { OnboardForm } from "./OnboardForm";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const { memberships } = await requireStaff("/staff/onboarding");
  if (memberships.length > 0) redirect("/staff");
  return (
    <main>
      <h1>Bienvenue 👋</h1>
      <p className="muted">Créez votre commerce. Une carte de départ est préparée selon votre type de commerce, vous pourrez tout modifier ensuite.</p>
      <OnboardForm />
    </main>
  );
}
