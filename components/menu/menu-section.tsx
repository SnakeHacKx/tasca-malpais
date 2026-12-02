import { useTranslations } from "next-intl";
import { localizedText, type Category, type Dish, type Locale } from "@/lib/data";
import { DishCard } from "./dish-card";

/** Contador de una categoría, p. ej. "4 platos" o "2 bebidas"; lo comparten carta y panel. */
export function useCategoryCount(category: Category, locale: Locale, count: number): string {
  const t = useTranslations("menu");
  const label = category.itemLabel?.[locale] ?? {
    one: t("items.one"),
    other: t("items.other"),
  };
  return t("count", { count, label: count === 1 ? label.one : label.other });
}

/** Sección de una categoría (Figma 8:5365): título, contador y tarjetas de plato. */
export function MenuSection({
  id,
  category,
  dishes,
  locale,
  onSelectDish,
}: {
  /** Id en el DOM; las pestañas desplazan hasta él. */
  id: string;
  category: Category;
  dishes: Dish[];
  locale: Locale;
  onSelectDish: (dishId: string) => void;
}) {
  const count = useCategoryCount(category, locale, dishes.length);
  const headingId = `${id}-title`;

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="flex scroll-mt-[calc(var(--menu-bar-height)+1rem)] flex-col gap-3"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id={headingId} className="font-display text-h1 text-text">
          {localizedText(category.name, locale)}
        </h2>
        <p className="text-caption whitespace-nowrap text-text-secondary">{count}</p>
      </div>
      <ul className="flex flex-col gap-3">
        {dishes.map((dish) => (
          <li key={dish.id}>
            <DishCard dish={dish} locale={locale} onSelect={() => onSelectDish(dish.id)} />
          </li>
        ))}
      </ul>
    </section>
  );
}
