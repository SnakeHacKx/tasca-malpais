"use client";

import { useId, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ActiveFilterBanner } from "@/components/menu/active-filter-banner";
import {
  AllergenFilterButton,
  AllergenFilterSheet,
} from "@/components/menu/allergen-filter-sheet";
import { CategoryTabs, type CategoryTabsHandle } from "@/components/menu/category-tabs";
import { CompactHeader } from "@/components/menu/compact-header";
import { DishDetail } from "@/components/menu/dish-detail";
import { MenuSection } from "@/components/menu/menu-section";
import { NoResults } from "@/components/menu/no-results";
import { RestaurantFooter } from "@/components/menu/restaurant-footer";
import { RestaurantHero } from "@/components/menu/restaurant-hero";
import { useAllergenFilter } from "@/components/menu/use-allergen-filter";
import { useDishParam } from "@/components/menu/use-dish-param";
import { useFilterSheet } from "@/components/menu/use-filter-sheet";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { isDishVisible } from "@/lib/allergen-filter";
import { localizedText, type Locale, type MenuSnapshot } from "@/lib/data";
import { useMenu } from "@/lib/data/use-menu";
import { menuTitle } from "@/lib/document-title";
import { useDocumentTitle } from "@/lib/use-document-title";

/** Carta pública: pinta el menú del repositorio, empezando por el snapshot del servidor. */
export function MenuView({ initial }: { initial: MenuSnapshot }) {
  const { menu, ready } = useMenu(initial);
  // El layout solo deja pasar los idiomas de `routing.locales`.
  const locale = useLocale() as Locale;
  const t = useTranslations("menu");
  useDocumentTitle(menuTitle(menu.restaurant.name, locale));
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

  const filter = useAllergenFilter(menu.restaurant.slug);
  const filterSheet = useFilterSheet();
  // Sin argumentos: los botones pasarían su evento como `afterClose`.
  const closeFilter = () => filterSheet.close();
  const excluded = new Set(filter.excluded);
  const filtering = excluded.size > 0;

  const categories = [...menu.categories].sort((a, b) => a.order - b.order);
  // Las categorías sin platos visibles no se muestran.
  const sections = categories
    .map((category) => ({
      id: `${idPrefix}${category.id}`,
      category,
      dishes: menu.dishes
        .filter((dish) => dish.categoryId === category.id && isDishVisible(dish, excluded))
        .sort((a, b) => a.order - b.order),
    }))
    .filter(({ dishes }) => dishes.length > 0);

  const tabsRef = useRef<CategoryTabsHandle>(null);

  /**
   * Ejecuta un cambio de filtro sin perder el sitio: vuelve a la sección que se leía, a la
   * siguiente con platos o a la anterior. Desde la portada, o sin secciones, va arriba.
   */
  const keepingPlace = (change: (afterChange: () => void) => void) => {
    const reading = tabsRef.current?.readingId() ?? null;
    const index = categories.findIndex(({ id }) => `${idPrefix}${id}` === reading);
    const candidates =
      index < 0 ? [] : [...categories.slice(index), ...categories.slice(0, index).reverse()];
    change(() => {
      // Con la carta ya repintada, solo están en el DOM las categorías con platos visibles.
      const target = candidates
        .map(({ id }) => `${idPrefix}${id}`)
        .find((id) => document.getElementById(id));
      if (target) tabsRef.current?.jumpTo(target);
      else window.scrollTo({ top: 0, behavior: "instant" });
    });
  };
  const removeFilter = () => keepingPlace(filter.remove);

  return (
    <div className="mx-auto w-full max-w-lg flex-1">
      {filtering ? (
        <CompactHeader restaurant={menu.restaurant} locale={locale} />
      ) : (
        <RestaurantHero restaurant={menu.restaurant} locale={locale} />
      )}
      {filtering && <ActiveFilterBanner excluded={filter.excluded} onRemove={removeFilter} />}
      {/* Con filtro, la barra sigue aunque no quede ningún plato: lleva su botón. */}
      {(sections.length > 0 || filtering) && (
        <CategoryTabs
          ref={tabsRef}
          items={sections.map(({ id, category }) => ({
            id,
            label: localizedText(category.name, locale),
          }))}
          action={
            <AllergenFilterButton count={excluded.size} onClick={filterSheet.open} />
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
        ) : filtering && menu.dishes.length > 0 ? (
          <NoResults onRemove={removeFilter} />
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
        open={filterSheet.isOpen}
        onClose={closeFilter}
        labelledBy={filterTitleId}
        closeOnBackdrop={false}
      >
        <AllergenFilterSheet
          selected={filter.draft}
          titleId={filterTitleId}
          onToggle={filter.toggleDraft}
          onClear={filter.clearDraft}
          // El filtro se aplica ya cerrada la hoja: antes, volver atrás desharía el
          // salto a la sección que se leía.
          onApply={() => filterSheet.close(() => keepingPlace(filter.apply))}
          onClose={closeFilter}
        />
      </BottomSheet>
    </div>
  );
}
