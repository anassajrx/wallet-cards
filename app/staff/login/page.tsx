import { LoginForm } from "./LoginForm";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <main>
      <h1>Espace commerçant</h1>
      <p className="muted">Connectez-vous pour ajouter des tampons ou des points.</p>
      <LoginForm next={next || "/staff"} />
    </main>
  );
}
