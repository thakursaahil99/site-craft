import { LangScope, Providers } from "@/components/providers";
import { getShell } from "@/lib/i18n/server";

export default async function MarketingLayout({ children }: LayoutProps<"/">) {
  const { lang, session } = await getShell();
  return (
    <Providers initialLang={lang} session={session}>
      <LangScope className="contents">{children}</LangScope>
    </Providers>
  );
}
