// Shown at once while a staff page loads.
export default function Loading() {
  return (
    <main aria-busy="true">
      <header className="topbar"><span className="skel" style={{ width: 140, height: 22 }} /></header>
      <div className="skel" style={{ height: 96, marginTop: 8 }} />
      <div className="skel" style={{ height: 56, marginTop: 16, borderRadius: 99 }} />
      <div className="skel" style={{ height: 180, marginTop: 16 }} />
    </main>
  );
}
