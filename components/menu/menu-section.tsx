import { useId } from "react";
import { useTranslations } from "next-intl";
import type { Category, Dish, Locale } from "@/lib/data";
import { DishCard } from "./dish-card";

/** Sección de una categoría (Figma 8:5365): título, contador y tarjetas de plato. */
export function MenuSection({
  category,
  dishes,
  locale,
}: {
  category: Category;
  dishes: Dish[];
  locale: Locale;
}) {
  const t = useTranslations("menu");
  const label = category.itemLabel?.[locale] ?? {
    one: t("items.one"),
    other: t("items.other"),
  };
  // Único aunque Next conserve oculta la carta del otro idioma al cambiar de ruta.
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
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
            <DishCard dish={dish} locale={locale} />
          </li>
        ))}
      </ul>
    </section>
  );
}
