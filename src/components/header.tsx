import { useTranslations } from "next-intl";
import { Globe, Mic } from "lucide-react";
import { LanguageSwitcher } from "./language-switcher";
import { Link } from "@/i18n/navigation";

export function Header() {
  const t = useTranslations("common");

  return (
    <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
      <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
        <div className="flex items-center gap-2 text-primary">
          <Globe className="h-5 w-5" />
          <Link href="/">
            <h1 className="text-lg font-bold text-foreground hover:text-primary transition-colors cursor-pointer">{t("appName")}</h1>
          </Link>
        </div>
        <div className="flex items-center gap-4">
          <Link
            href="/live"
            className="flex items-center gap-2 hover:text-primary transition-colors"
            title={t("appName") + " Live"}
          >
            <Mic className="h-5 w-5" />
          </Link>
          <LanguageSwitcher />
        </div>
      </div>
    </header>
  );
}
