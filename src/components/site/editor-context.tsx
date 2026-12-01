"use client";
import { createContext, useContext } from "react";
import type { EditorUi } from "./editor-ui";

/** Present only inside the builder's live preview. Public sites render without it. */
export type EditorApi = {
  onText: (path: string, value: string) => void;
  onImage: (path: string) => void;
  onRewrite: (sectionId: string) => void;
  onRemove: (sectionId: string) => void;
  busySection: string | null;
  ui: EditorUi;
};

export const EditorContext = createContext<EditorApi | null>(null);

export function useEditor() {
  return useContext(EditorContext);
}
