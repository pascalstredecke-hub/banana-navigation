import type { Metadata } from "next";
import { NavigationScreen } from "@/features/navigation/components/NavigationScreen";

export const metadata: Metadata = { title: "Navigation" };

export default function NavigationPage() {
  return <NavigationScreen />;
}
