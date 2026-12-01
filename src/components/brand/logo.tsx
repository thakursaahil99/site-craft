import { cn } from "@/lib/cn";

/** SiteCraft mark: a browser window with an AI spark. Replaceable placeholder. */
export function LogoMark({ className, animated = false }: { className?: string; animated?: boolean }) {
  return (
    <svg viewBox="0 0 48 48" className={cn("shrink-0", className)} aria-hidden="true">
      <defs>
        <linearGradient id="sc-mark-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4a3ef0" />
          <stop offset="1" stopColor="#2a20a8" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="13" fill="url(#sc-mark-bg)" />
      <rect x="9" y="12" width="30" height="24" rx="5" fill="none" stroke="#fff" strokeOpacity=".92" strokeWidth="2.6" />
      <path d="M9 18.5h30" stroke="#fff" strokeOpacity=".92" strokeWidth="2.6" />
      <circle cx="13.2" cy="15.3" r="1.1" fill="#fff" />
      <circle cx="16.8" cy="15.3" r="1.1" fill="#fff" />
      <path
        d="M24 21.5l1.7 4 4 1.7-4 1.7-1.7 4-1.7-4-4-1.7 4-1.7z"
        fill="#FFB020"
        className={animated ? "origin-[24px_27px] animate-[twinkle_2.4s_ease-in-out_infinite]" : undefined}
      />
    </svg>
  );
}

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark className="size-9" animated />
      {!compact && (
        <span className="font-display text-[1.2rem] font-bold tracking-tight text-ink">
          SiteCraft<span className="ml-0.5 rounded-md bg-amber px-1.5 py-0.5 text-[0.7rem] font-extrabold text-ink align-[3px]">AI</span>
        </span>
      )}
    </span>
  );
}
