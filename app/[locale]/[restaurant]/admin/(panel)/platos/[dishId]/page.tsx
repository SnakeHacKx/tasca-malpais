import { Suspense } from "react";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { DishForm } from "@/components/admin/dish-form";
import { getMenuRepository } from "@/lib/data";
import { routing } from "@/i18n/routing";

type Props = PageProps<"/[locale]/[restaurant]/admin/platos/[dishId]">;

/** Solo los platos del seed: los creados en el navegador se generan al visitarlos. */
export async function generateStaticParams({ params }: { params: { restaurant: string } }) {
  const menu = await getMenuRepository().getMenu(params.restaurant);
  return (menu?.dishes ?? []).map((dish) => ({ dishId: dish.id }));
}

export default function EditDishPage({ params }: Props) {
  // `params` se lee dentro de Suspense para que la navegación sea instantánea (Cache Components).
  return (
    <Suspense fallback={null}>
      <EditDishContent params={params} />
    </Suspense>
  );
}

async function EditDishContent({ params }: { params: Props["params"] }) {
  const { locale, restaurant, dishId } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const menu = await getMenuRepository().getMenu(restaurant);
  if (!menu) notFound();

  // El servidor solo conoce el seed: si el plato existe se decide en el navegador.
  return <DishForm key={dishId} initial={menu} dishId={dishId} />;
}
