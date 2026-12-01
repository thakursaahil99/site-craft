import type { Metadata } from "next";
import { Cms } from "@/components/builder/cms/cms";

export const metadata: Metadata = { title: "Manage content" };

export default async function ContentPage({ params }: PageProps<"/sites/[id]/content">) {
  const { id } = await params;
  return <Cms id={id} />;
}
