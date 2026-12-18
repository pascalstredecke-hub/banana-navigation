import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/PageHeader";
import { FavoritesManager } from "@/features/favorites/components/FavoritesManager";

export const metadata: Metadata = { title: "Favoriten" };

export default function FavoritesPage() {
  return (
    <>
      <PageHeader kicker="Deine Orte" title="Favoriten">
        Lege Zuhause und Arbeit fest und speichere Lieblingsorte für den Schnellstart.
      </PageHeader>
      <Suspense>
        <FavoritesManager />
      </Suspense>
    </>
  );
}
