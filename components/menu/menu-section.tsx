import { useTranslations } from "next-intl";
import type { Category, Dish, Locale } from "@/lib/data";
import { DishCard } from "./dish-card";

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
  const t = useTranslations("menu");
  const label = category.itemLabel?.[locale] ?? {
    one: t("items.one"),
    other: t("items.other"),
  };
  const headingId = `${id}-title`;

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="flex scroll-mt-[calc(var(--menu-bar-height)+1rem)] flex-col gap-3"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id={headingId} className="font-display text-h1 text-text">
          {category.name[locale]}
        </h2>
        <p className="text-caption whitespace-nowrap text-text-secondary">
          {t("count", {
            count: dishes.length,
            label: dishes.length === 1 ? label.one : label.other,
          })}
        </p>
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
