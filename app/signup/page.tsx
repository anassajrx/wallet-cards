import Link from "next/link";
import { SignupForm } from "./SignupForm";

export default function SignupPage() {
  return (
    <main>
      <h1>Créer la carte fidélité de mon commerce</h1>
      <p className="muted">Café, restaurant, coiffure, magasin… Vos clients reçoivent une carte sur leur téléphone, sans application.</p>
      <SignupForm />
      <p className="muted">Déjà un compte ? <Link href="/staff/login">Se connecter</Link></p>
    </main>
  );
}
