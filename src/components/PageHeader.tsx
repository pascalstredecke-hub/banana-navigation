export function PageHeader({ kicker, title, children }: { kicker: string; title: string; children?: React.ReactNode }) {
  return (
    <header className="mb-6">
      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-neon-pink">{kicker}</p>
      <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">{title}</h1>
      {children && <div className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{children}</div>}
    </header>
  );
}
