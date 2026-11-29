import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

/** Conmutador ES / EN (Figma 15:3921): lleva a la misma carta en el otro idioma. */
export function LanguageSwitcher({ slug }: { slug: string }) {
  const current = useLocale();
  const t = useTranslations("menu.language");

  return (
    // 3 px de relleno + 1 px de borde = los 52 px de alto de Figma.
    <nav aria-label={t("label")} className="flex rounded-full border border-border bg-surface p-[3px]">
      {routing.locales.map((locale) => {
        const active = locale === current;
        return (
          <Link
            key={locale}
            href={`/${slug}`}
            locale={locale}
            hrefLang={locale}
            aria-current={active ? "page" : undefined}
            className={`flex size-11 items-center justify-center rounded-full text-small uppercase ${
              active ? "bg-primary text-surface" : "text-text-secondary"
            }`}
          >
            {locale}
          </Link>
        );
      })}
    </nav>
  );
}
