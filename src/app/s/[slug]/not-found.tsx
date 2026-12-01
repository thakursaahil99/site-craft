import { rootUrl } from "@/lib/env";

export default function SiteNotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-paper px-6 text-center">
      <div className="max-w-sm">
        <p className="font-display text-7xl font-extrabold text-brand">404</p>
        <h1 className="mt-4 font-display text-2xl font-bold">This website isn&apos;t live yet</h1>
        <p className="mt-2 text-ink-3">It may still be a draft, or the address may have changed.</p>
        <a href={rootUrl()} className="mt-6 inline-flex h-12 items-center rounded-2xl bg-brand px-5 font-semibold text-white">
          Make your own with SiteCraft AI
        </a>
      </div>
    </main>
  );
}
