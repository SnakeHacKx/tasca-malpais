import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { PanelGuard } from "@/components/admin/panel-guard";
import { getMenuRepository, listRestaurantSlugs } from "@/lib/data";
import { adminTitle } from "@/lib/document-title";
import { routing } from "@/i18n/routing";

type Props = { children: ReactNode; params: Promise<{ locale: string; restaurant: string }> };

export async function generateStaticParams() {
  const slugs = await listRestaurantSlugs();
  return routing.locales.flatMap((locale) =>
    slugs.map((restaurant) => ({ locale, restaurant })),
  );
}

export async function generateMetadata({ params }: { params: Props["params"] }): Promise<Metadata> {
  const { locale, restaurant } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const menu = await getMenuRepository().getMenu(restaurant);
  return menu ? { title: adminTitle(menu.restaurant.name, locale) } : {};
}

export default function PanelLayout({ children, params }: Props) {
  // `params` se lee dentro de Suspense para que la navegación sea instantánea (Cache Components).
  return (
    <Suspense fallback={null}>
      <PanelContent params={params}>{children}</PanelContent>
    </Suspense>
  );
}

async function PanelContent({ children, params }: Props) {
  const { locale, restaurant } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const menu = await getMenuRepository().getMenu(restaurant);
  if (!menu) notFound();

  return (
    <PanelGuard initial={menu}>
      {children}
    </PanelGuard>
  );
}
