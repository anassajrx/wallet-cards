import Link from "next/link";

export default function Home() {
  return (
    <main>
      <h1>Cartes de fidélité</h1>
      <p className="muted">Scannez le QR code du commerce pour obtenir votre carte.</p>
      <Link className="btn secondary" href="/staff">Espace commerçant</Link>
    </main>
  );
}
