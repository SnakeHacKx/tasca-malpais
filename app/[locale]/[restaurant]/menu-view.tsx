"use client";

import { useId } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CategoryTabs } from "@/components/menu/category-tabs";
import { MenuSection } from "@/components/menu/menu-section";
import { RestaurantFooter } from "@/components/menu/restaurant-footer";
import { RestaurantHero } from "@/components/menu/restaurant-hero";
import type { Locale, MenuSnapshot } from "@/lib/data";
import { useMenu } from "@/lib/data/use-menu";

/** Carta pública: pinta el menú del repositorio, empezando por el snapshot del servidor. */
export function MenuView({ initial }: { initial: MenuSnapshot }) {
  const menu = useMenu(initial);
  // El layout solo deja pasar los idiomas de `routing.locales`.
  const locale = useLocale() as Locale;
  const t = useTranslations("menu");
  // Prefijo único: Next conserva oculta la carta del otro idioma al cambiar de ruta.
  const idPrefix = useId();

  // Las categorías sin platos no se muestran.
  const sections = [...menu.categories]
    .sort((a, b) => a.order - b.order)
    .map((category) => ({
      id: `${idPrefix}${category.id}`,
      category,
      dishes: menu.dishes
        .filter((dish) => dish.categoryId === category.id)
        .sort((a, b) => a.order - b.order),
    }))
    .filter(({ dishes }) => dishes.length > 0);

  return (
    <div className="mx-auto w-full max-w-lg flex-1">
      <RestaurantHero restaurant={menu.restaurant} locale={locale} />
      {sections.length > 0 && (
        <CategoryTabs
          items={sections.map(({ id, category }) => ({ id, label: category.name[locale] }))}
        />
      )}
      <main>
        {sections.length > 0 ? (
          <div className="flex flex-col gap-8 px-4 pt-4 pb-6">
            {sections.map(({ id, category, dishes }) => (
              <MenuSection
                key={category.id}
                id={id}
                category={category}
                dishes={dishes}
                locale={locale}
              />
            ))}
          </div>
        ) : (
          <p className="px-4 py-8 text-center text-body text-text-secondary">{t("empty")}</p>
        )}
      </main>
      <RestaurantFooter restaurant={menu.restaurant} locale={locale} />
    </div>
  );
}
