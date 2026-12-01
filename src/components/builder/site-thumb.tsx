"use client";
import { memo, useEffect, useRef, useState } from "react";
import { SiteRenderer } from "@/components/site/site-renderer";
import type { SiteContent } from "@/lib/content/schema";
import type { TemplateId } from "@/lib/content/templates";

const PHONE_WIDTH = 390;

/** A live, scaled-down render of the site's first screen — always matches the real thing. */
export const SiteThumb = memo(function SiteThumb({ content, templateId }: { content: SiteContent; templateId: TemplateId }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.42);

  useEffect(() => {
    const node = box.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / PHONE_WIDTH));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={box} className="pointer-events-none relative h-full w-full overflow-hidden" aria-hidden="true" inert>
      <div className="absolute top-0 left-0 origin-top-left" style={{ width: PHONE_WIDTH, transform: `scale(${scale})` }}>
        <SiteRenderer content={{ ...content, sections: content.sections.slice(0, 3) }} templateId={templateId} />
      </div>
    </div>
  );
});
