import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid-bg flex h-screen-dvh flex-col items-center justify-center p-6 text-center">
      <p className="font-display text-7xl font-bold neon-text">404</p>
      <p className="mt-2 text-muted">Diese Straße gibt es nicht.</p>
      <Link href="/" className="btn-neon mt-6 rounded-2xl px-6 py-3 font-semibold text-white">
        Zur Karte
      </Link>
    </main>
  );
}
