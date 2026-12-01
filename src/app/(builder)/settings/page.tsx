import type { Metadata } from "next";
import { Settings } from "@/components/builder/settings";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return <Settings />;
}
