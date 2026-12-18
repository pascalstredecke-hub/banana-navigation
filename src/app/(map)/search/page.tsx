import type { Metadata } from "next";
import { SearchScreen } from "@/features/search/components/SearchScreen";

export const metadata: Metadata = { title: "Suche" };

export default function SearchPage() {
  return <SearchScreen />;
}
