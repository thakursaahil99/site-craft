import { ImageResponse } from "next/og";

export const dynamic = "force-static";

const FILES = {
  "icon-192.png": { size: 192, maskable: false },
  "icon-512.png": { size: 512, maskable: false },
  "maskable-512.png": { size: 512, maskable: true },
  "apple-icon.png": { size: 180, maskable: true },
} as const;

export function generateStaticParams() {
  return Object.keys(FILES).map((file) => ({ file }));
}

/** PNG app icons rendered from the SiteCraft mark (spark + browser window). */
export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const spec = FILES[file as keyof typeof FILES];
  if (!spec) return new Response("Not found", { status: 404 });
  const { size, maskable } = spec;
  const pad = maskable ? size * 0.2 : size * 0.1;
  const inner = size - pad * 2;

  return new ImageResponse(
    (
      <div style={{ width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center", background: maskable ? "#3B2FDB" : "transparent" }}>
        <svg width={inner} height={inner} viewBox="0 0 48 48">
          {!maskable && <rect x="2" y="2" width="44" height="44" rx="13" fill="#3B2FDB" />}
          <rect x="9" y="12" width="30" height="24" rx="5" fill="none" stroke="#fff" strokeWidth="2.6" />
          <path d="M9 18.5h30" stroke="#fff" strokeWidth="2.6" />
          <circle cx="13.2" cy="15.3" r="1.1" fill="#fff" />
          <circle cx="16.8" cy="15.3" r="1.1" fill="#fff" />
          <path d="M24 21.5l1.7 4 4 1.7-4 1.7-1.7 4-1.7-4-4-1.7 4-1.7z" fill="#FFB020" />
        </svg>
      </div>
    ),
    { width: size, height: size, headers: { "Cache-Control": "public, max-age=604800, immutable" } },
  );
}
