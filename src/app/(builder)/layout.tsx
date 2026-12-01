import { redirect } from "next/navigation";
import { LangScope, Providers } from "@/components/providers";
import { StatusBanner } from "@/components/pwa/status-banner";
import { getShell } from "@/lib/i18n/server";

/** Builder screens. In cloud mode they require a signed-in owner; in demo mode anyone can try them. */
export default async function BuilderLayout({ children }: LayoutProps<"/">) {
  const { lang, user, session } = await getShell();
  if (session.mode === "cloud" && !user) redirect("/sign-in");
  return (
    <Providers initialLang={lang} session={session}>
      <LangScope className="min-h-dvh bg-paper">
        <StatusBanner />
        {children}
      </LangScope>
    </Providers>
  );
}
