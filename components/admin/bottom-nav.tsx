"use client";

import { List, QrCode, Store, Utensils } from "lucide-react";
import type { ComponentProps } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

const TABS = [
  { segment: "platos", label: "dishes", Icon: Utensils },
  { segment: "categorias", label: "categories", Icon: List },
  { segment: "restaurante", label: "restaurant", Icon: Store },
  { segment: "qr", label: "qr", Icon: QrCode },
] as const;

/** Da el `onNavigate` de un enlace que puede abandonar cambios sin guardar. */
export type GuardNavigation = (
  href: string,
  replace?: boolean,
) => NonNullable<ComponentProps<typeof Link>["onNavigate"]>;

/** Barra inferior fija del panel (Figma 15:4003). */
export function BottomNav({
  slug,
  guardNavigation,
}: {
  slug: string;
  guardNavigation: GuardNavigation;
}) {
  const pathname = usePathname();
  const t = useTranslations("admin.nav");

  return (
    <nav
      aria-label={t("label")}
      className="fixed inset-x-0 bottom-0 z-10 mx-auto flex h-20 w-full max-w-lg items-start border-t border-border bg-surface px-2 pt-3 pb-4.5"
    >
      {TABS.map(({ segment, label, Icon }) => {
        const href = `/${slug}/admin/${segment}`;
        // Sigue marcada en las pantallas que cuelgan de la sección.
        const current = pathname === href;
        const active = current || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={segment}
            href={href}
            onNavigate={guardNavigation(href)}
            aria-current={current ? "page" : active ? "true" : undefined}
            className={`flex h-12.5 min-w-0 flex-1 flex-col items-center justify-center gap-1.5 text-small ${
              active ? "text-primary" : "text-text-secondary"
            }`}
          >
            {/* En Figma el icono no cambia de color: solo la etiqueta marca la pestaña. */}
            <Icon
              aria-hidden="true"
              size={22}
              strokeWidth={1.6}
              absoluteStrokeWidth
              className="shrink-0 text-text"
            />
            {t(label)}
          </Link>
        );
      })}
    </nav>
  );
}
