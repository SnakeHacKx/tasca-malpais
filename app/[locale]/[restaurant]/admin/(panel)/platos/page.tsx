import { Suspense } from "react";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { DishList } from "@/components/admin/dish-list";
import { getMenuRepository } from "@/lib/data";
import { routing } from "@/i18n/routing";

type Props = PageProps<"/[locale]/[restaurant]/admin/platos">;

export default function DishesPage({ params }: Props) {
  // `params` se lee dentro de Suspense para que la navegación sea instantánea (Cache Components).
  return (
    <Suspense fallback={null}>
      <DishesContent params={params} />
    </Suspense>
  );
}

async function DishesContent({ params }: { params: Props["params"] }) {
  const { locale, restaurant } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const menu = await getMenuRepository().getMenu(restaurant);
  if (!menu) notFound();

  return <DishList initial={menu} />;
}
