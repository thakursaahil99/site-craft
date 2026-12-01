import type { Metadata } from "next";
import { Suspense } from "react";
import { Editor } from "@/components/builder/editor/editor";

export const metadata: Metadata = { title: "Edit your site" };

export default async function EditSitePage({ params }: PageProps<"/sites/[id]">) {
  const { id } = await params;
  return (
    <Suspense>
      <Editor id={id} />
    </Suspense>
  );
}
