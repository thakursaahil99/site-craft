import type { Metadata } from "next";
import { Suspense } from "react";
import { DemoPreview } from "@/components/builder/demo-preview";

export const metadata: Metadata = { title: "Preview", robots: { index: false } };

/** Demo mode only: shows a "published" site stored on this device. */
export default async function PreviewPage({ params }: PageProps<"/preview/[id]">) {
  const { id } = await params;
  return (
    <Suspense>
      <DemoPreview id={id} />
    </Suspense>
  );
}
