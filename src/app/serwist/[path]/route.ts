import { createSerwistRoute } from "@serwist/turbopack";

// Bundles src/app/sw.ts and serves it at /serwist/sw.js (Turbopack-compatible Serwist setup).
const revision = crypto.randomUUID();

export const { dynamic, dynamicParams, revalidate, generateStaticParams, GET } = createSerwistRoute({
  additionalPrecacheEntries: [{ url: "/offline", revision }],
  swSrc: "src/app/sw.ts",
  useNativeEsbuild: true,
});
