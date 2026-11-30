"use client";

import { useId } from "react";
import { ExternalLink } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useCategoryCount } from "@/components/menu/menu-section";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { Category, Dish, Locale, MenuSnapshot } from "@/lib/data";
import { useMenu } from "@/lib/data/use-menu";
import { DishRow } from "./dish-row";

/** Lista de platos del panel (Figma A2 11:6008). */
export function DishList({ initial }: { initial: MenuSnapshot }) {
  const { menu, ready } = useMenu(initial);
  // El layout solo deja pasar los idiomas de `routing.locales`.
  const locale = useLocale() as Locale;
  const t = useTranslations("admin");

  // A diferencia de la carta, las categorías vacías se muestran.
  const sections = [...menu.categories]
    .sort((a, b) => a.order - b.order)
    .map((category) => ({
      category,
      dishes: menu.dishes
        .filter((dish) => dish.categoryId === category.id)
        .sort((a, b) => a.order - b.order),
    }));

  return (
    <main>
      {/* Cabecera de pantalla del panel (Figma 11:6009). */}
      <header className="flex h-22 items-center gap-2 px-4 pt-4">
        <h1 className="min-w-0 flex-1 font-display text-h1 text-text">{t("nav.dishes")}</h1>
        {/* En otra pestaña, para no perder el panel. */}
        <Link
          href={`/${menu.restaurant.slug}`}
          target="_blank"
          rel="noopener"
          className="flex min-h-11 shrink-0 items-center gap-1.5 text-small text-primary"
        >
          {t("dishes.viewMenu")}
          <ExternalLink aria-hidden="true" size={16} strokeWidth={1.6} absoluteStrokeWidth />
        </Link>
      </header>
      {/* Hasta leer el repositorio no se pinta: se guardaría sobre los datos del seed. */}
      {ready && (
        // El margen inferior deja el último plato por encima del botón fijo.
        <div className="flex flex-col gap-6 px-4 pt-2 pb-20">
          {sections.map(({ category, dishes }) => (
            <DishSection key={category.id} category={category} dishes={dishes} locale={locale} />
          ))}
        </div>
      )}
      {/* Acciones de la lista (Figma 11:6152), justo encima de la barra inferior. */}
      <div className="fixed inset-x-0 bottom-20 z-10 mx-auto h-19 w-full max-w-lg bg-bg px-4 pt-3">
        {/* Se activa con el alta de platos (spec 06). */}
        <Button disabled>{t("dishes.newDish")}</Button>
      </div>
    </main>
  );
}

function DishSection({
  category,
  dishes,
  locale,
}: {
  category: Category;
  dishes: Dish[];
  locale: Locale;
}) {
  const count = useCategoryCount(category, locale, dishes.length);
  // Prefijo único: Next conserva oculta la lista del otro idioma al cambiar de ruta.
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-3">
        <h2 id={headingId} className="text-body font-semibold text-text">
          {category.name[locale]}
        </h2>
        <p className="text-small font-normal whitespace-nowrap text-text-secondary">{count}</p>
      </div>
      <ul className="flex flex-col gap-2.5">
        {dishes.map((dish) => (
          <li key={dish.id}>
            <DishRow dish={dish} locale={locale} />
          </li>
        ))}
      </ul>
    </section>
  );
}
