"use client";

import { useTranslations } from "next-intl";
import { ALLERGENS, type MenuSnapshot } from "@/lib/data";
import { useMenu } from "@/lib/data/use-menu";

/**
 * Comprobación provisional de la spec 01: lee el menú a través del repositorio y muestra
 * nombre, recuentos y alérgenos. La spec 02 la sustituye por la carta real.
 */
export function MenuCheck({ initial }: { initial: MenuSnapshot }) {
  const menu = useMenu(initial);
  const t = useTranslations("allergens");
  const tCheck = useTranslations("menuCheck");

  return (
    <main className="mx-auto w-full max-w-[390px] flex-1 p-4">
      <h1 className="font-display text-display text-text">{menu.restaurant.name}</h1>
      <p className="mt-2 text-body text-text-secondary">
        {tCheck("summary", {
          categories: menu.categories.length,
          dishes: menu.dishes.length,
        })}
      </p>
      <ul className="mt-6 grid grid-cols-2 gap-2">
        {ALLERGENS.map(({ id }) => (
          <li
            key={id}
            className="rounded-lg border border-border bg-surface px-3 py-2 text-small text-text"
          >
            {t(id)}
          </li>
        ))}
      </ul>
    </main>
  );
}
