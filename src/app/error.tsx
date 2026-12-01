"use client";
import { ErrorScreen } from "@/components/system-screens";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorScreen digest={error.digest} reset={reset} />;
}
