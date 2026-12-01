import type { Metadata } from "next";
import { MySites } from "@/components/builder/my-sites";

export const metadata: Metadata = { title: "My sites" };

export default function SitesPage() {
  return <MySites />;
}
