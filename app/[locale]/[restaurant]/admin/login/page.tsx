import type { Metadata } from "next";
import { Suspense } from "react";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { LoginForm } from "@/components/admin/login-form";
import { getMenuRepository, listRestaurantSlugs } from "@/lib/data";
import { adminTitle } from "@/lib/document-title";
import { routing } from "@/i18n/routing";

type Props = PageProps<"/[locale]/[restaurant]/admin/login">;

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

export default function LoginPage({ params }: Props) {
  // `params` se lee dentro de Suspense para que la navegación sea instantánea (Cache Components).
  return (
    <Suspense fallback={null}>
      <LoginContent params={params} />
    </Suspense>
  );
}

async function LoginContent({ params }: { params: Props["params"] }) {
  const { locale, restaurant } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const menu = await getMenuRepository().getMenu(restaurant);
  if (!menu) notFound();

  return <LoginForm initial={menu} />;
}
