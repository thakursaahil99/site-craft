import { LogoMark } from "@/components/brand/logo";

export default function Loading() {
  return (
    <div className="grid min-h-[70dvh] place-items-center" role="status" aria-label="Loading">
      <div className="flex flex-col items-center gap-4">
        <LogoMark className="size-14 animate-[float_2.4s_ease-in-out_infinite]" animated />
        <div className="skeleton h-2 w-24 rounded-full" />
      </div>
    </div>
  );
}
