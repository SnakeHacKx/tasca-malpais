"use client";

import { useId, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  AllergenFilterButton,
  AllergenFilterSheet,
} from "@/components/menu/allergen-filter-sheet";
import { CategoryTabs } from "@/components/menu/category-tabs";
import { DishDetail } from "@/components/menu/dish-detail";
import { MenuSection } from "@/components/menu/menu-section";
import { RestaurantFooter } from "@/components/menu/restaurant-footer";
import { RestaurantHero } from "@/components/menu/restaurant-hero";
import { useAllergenFilter } from "@/components/menu/use-allergen-filter";
import { useDishParam } from "@/components/menu/use-dish-param";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { isDishVisible } from "@/lib/allergen-filter";
import type { Locale, MenuSnapshot } from "@/lib/data";
import { useMenu } from "@/lib/data/use-menu";

/** Carta pública: pinta el menú del repositorio, empezando por el snapshot del servidor. */
export function MenuView({ initial }: { initial: MenuSnapshot }) {
  const { menu, ready } = useMenu(initial);
  // El layout solo deja pasar los idiomas de `routing.locales`.
  const locale = useLocale() as Locale;
  const t = useTranslations("menu");
  // Prefijo único: Next conserva oculta la carta del otro idioma al cambiar de ruta.
  const idPrefix = useId();
  const detailTitleId = `${idPrefix}dish-title`;
  const filterTitleId = `${idPrefix}filter-title`;

  const {
    dishId: openDishId,
    open: openDish,
    close: closeDetail,
  } = useDishParam(
    menu.dishes.map(({ id }) => id),
    ready,
  );
  // El último plato abierto sigue pintado mientras la hoja sale.
  const [lastDishId, setLastDishId] = useState<string | null>(null);
  if (openDishId !== null && openDishId !== lastDishId) setLastDishId(openDishId);
  const detailDish = menu.dishes.find(({ id }) => id === (openDishId ?? lastDishId));

  const filter = useAllergenFilter();
  const [filterOpen, setFilterOpen] = useState(false);
  const closeFilter = () => setFilterOpen(false);
  const excluded = new Set(filter.excluded);

  // Las categorías sin platos visibles no se muestran.
  const sections = [...menu.categories]
    .sort((a, b) => a.order - b.order)
    .map((category) => ({
      id: `${idPrefix}${category.id}`,
      category,
      dishes: menu.dishes
        .filter((dish) => dish.categoryId === category.id && isDishVisible(dish, excluded))
        .sort((a, b) => a.order - b.order),
    }))
    .filter(({ dishes }) => dishes.length > 0);

  return (
    <div className="mx-auto w-full max-w-lg flex-1">
      <RestaurantHero restaurant={menu.restaurant} locale={locale} />
      {/* Con filtro, la barra sigue aunque no quede ningún plato: lleva su botón. */}
      {(sections.length > 0 || excluded.size > 0) && (
        <CategoryTabs
          items={sections.map(({ id, category }) => ({ id, label: category.name[locale] }))}
          action={
            <AllergenFilterButton count={excluded.size} onClick={() => setFilterOpen(true)} />
          }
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
                onSelectDish={openDish}
              />
            ))}
          </div>
        ) : (
          <p className="px-4 py-8 text-center text-body text-text-secondary">{t("empty")}</p>
        )}
      </main>
      <RestaurantFooter restaurant={menu.restaurant} locale={locale} />
      <BottomSheet
        open={openDishId !== null && detailDish !== undefined}
        onClose={closeDetail}
        labelledBy={detailTitleId}
      >
        {detailDish && (
          <DishDetail
            key={detailDish.id}
            dish={detailDish}
            locale={locale}
            titleId={detailTitleId}
            onClose={closeDetail}
          />
        )}
      </BottomSheet>
      <BottomSheet
        open={filterOpen}
        onClose={closeFilter}
        labelledBy={filterTitleId}
        closeOnBackdrop={false}
      >
        <AllergenFilterSheet
          selected={filter.draft}
          titleId={filterTitleId}
          onToggle={filter.toggleDraft}
          onClear={filter.clearDraft}
          onApply={() => {
            filter.apply();
            closeFilter();
          }}
          onClose={closeFilter}
        />
      </BottomSheet>
    </div>
  );
}
