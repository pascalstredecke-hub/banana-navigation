import { Sidebar } from "@/components/layout/Sidebar";
import { TabBar } from "@/components/layout/TabBar";

/** Layout für Inhaltsseiten ohne Karte (Favoriten, Einstellungen, Über). */
export default function PagesLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid-bg relative h-screen-dvh w-full overflow-hidden bg-night">
      <Sidebar />
      <main
        className="scrollbar-none h-full overflow-y-auto px-4 pb-32 lg:pb-10 lg:pl-[112px] lg:pr-8"
        style={{ paddingTop: "calc(var(--safe-top) + 20px)" }}
      >
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
      <div className="fixed inset-x-3 z-30 lg:hidden" style={{ bottom: "calc(var(--safe-bottom) + 10px)" }}>
        <TabBar />
      </div>
    </div>
  );
}
