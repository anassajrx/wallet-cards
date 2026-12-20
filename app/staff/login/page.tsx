import Link from "next/link";
import { LoginForm } from "./LoginForm";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; confirmed?: string }> }) {
  const { next, confirmed } = await searchParams;
  return (
    <main>
      <h1>Espace commerçant</h1>
      <p className="muted">Connectez-vous pour ajouter des tampons ou des points.</p>
      {confirmed && <p className="ok">Email confirmé. Connectez-vous pour continuer.</p>}
      <LoginForm next={next || "/staff"} />
      <p className="muted">Pas encore de compte ? <Link href="/signup">Créer mon commerce</Link></p>
    </main>
  );
}
