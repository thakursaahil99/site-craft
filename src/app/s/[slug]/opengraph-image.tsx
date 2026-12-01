import { ImageResponse } from "next/og";
import { readableOn } from "@/lib/content/colors";
import { resolvedTheme } from "@/lib/content/schema";
import { getPublishedSite } from "@/lib/sites/server";

export const alt = "Website preview";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 3600;

/** Share card for WhatsApp / social previews, drawn from the site's theme. */
export default async function OpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const site = await getPublishedSite(slug);
  const name = site?.content.business.name ?? "SiteCraft AI";
  const tagline = site?.content.business.tagline ?? site?.content.meta?.description ?? "";
  const theme = resolvedTheme(site?.content ?? {});
  const ink = readableOn(theme.primary);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: theme.primary, color: ink, position: "relative" }}>
        <div style={{ position: "absolute", right: -120, top: -120, width: 520, height: 520, borderRadius: 520, background: theme.accent, opacity: 0.85, display: "flex" }} />
        <div style={{ position: "absolute", right: 140, bottom: -160, width: 360, height: 360, borderRadius: 360, border: `40px solid ${theme.accent}`, opacity: 0.35, display: "flex" }} />
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 84, height: 84, borderRadius: 24, background: ink, color: theme.primary, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 48, fontWeight: 800 }}>{name.charAt(0).toUpperCase()}</div>
          <div style={{ fontSize: 30, opacity: 0.8, display: "flex" }}>{site?.content.business.address?.split(",").slice(-2).join(",") ?? ""}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", maxWidth: 900 }}>
          <div style={{ fontSize: 92, fontWeight: 800, lineHeight: 1, letterSpacing: -3, display: "flex" }}>{name}</div>
          {tagline && <div style={{ marginTop: 24, fontSize: 40, opacity: 0.85, lineHeight: 1.2, display: "flex" }}>{tagline.slice(0, 110)}</div>}
        </div>
        <div style={{ display: "flex", fontSize: 24, opacity: 0.7 }}>✦ Made with SiteCraft AI</div>
      </div>
    ),
    size,
  );
}
