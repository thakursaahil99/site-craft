import type { Metadata } from "next";
import { Wizard } from "@/components/builder/wizard";

export const metadata: Metadata = { title: "Craft a new site" };

export default function NewSitePage() {
  return <Wizard />;
}
