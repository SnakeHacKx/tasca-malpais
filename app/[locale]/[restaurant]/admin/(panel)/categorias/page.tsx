import { Suspense } from "react";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { CategoryList } from "@/components/admin/category-list";
import { getMenuRepository } from "@/lib/data";
import { routing } from "@/i18n/routing";

type Props = PageProps<"/[locale]/[restaurant]/admin/categorias">;

export default function CategoriesPage({ params }: Props) {
  // `params` se lee dentro de Suspense para que la navegación sea instantánea (Cache Components).
  return (
    <Suspense fallback={null}>
      <CategoriesContent params={params} />
    </Suspense>
  );
}

async function CategoriesContent({ params }: { params: Props["params"] }) {
  const { locale, restaurant } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const menu = await getMenuRepository().getMenu(restaurant);
  if (!menu) notFound();

  return <CategoryList initial={menu} />;
}
