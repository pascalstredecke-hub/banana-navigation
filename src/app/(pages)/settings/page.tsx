import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { SettingsPanel } from "@/features/settings/components/SettingsPanel";

export const metadata: Metadata = { title: "Einstellungen" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader kicker="System" title="Einstellungen" />
      <SettingsPanel />
    </>
  );
}
