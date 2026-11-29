"use client";

import { useLocale, useTranslations } from "next-intl";
import { MenuSection } from "@/components/menu/menu-section";
import { RestaurantHero } from "@/components/menu/restaurant-hero";
import type { Locale, MenuSnapshot } from "@/lib/data";
import { useMenu } from "@/lib/data/use-menu";

/** Carta pública: pinta el menú del repositorio, empezando por el snapshot del servidor. */
export function MenuView({ initial }: { initial: MenuSnapshot }) {
  const menu = useMenu(initial);
  // El layout solo deja pasar los idiomas de `routing.locales`.
  const locale = useLocale() as Locale;
  const t = useTranslations("menu");

  // Las categorías sin platos no se muestran.
  const sections = [...menu.categories]
    .sort((a, b) => a.order - b.order)
    .map((category) => ({
      category,
      dishes: menu.dishes
        .filter((dish) => dish.categoryId === category.id)
        .sort((a, b) => a.order - b.order),
    }))
    .filter(({ dishes }) => dishes.length > 0);

  return (
    <div className="mx-auto w-full max-w-lg flex-1">
      <RestaurantHero restaurant={menu.restaurant} locale={locale} />
      <main>
        {sections.length > 0 ? (
          <div className="flex flex-col gap-8 px-4 pt-4 pb-6">
            {sections.map(({ category, dishes }) => (
              <MenuSection
                key={category.id}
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
    </div>
  );
}
