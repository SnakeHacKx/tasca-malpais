import { localizedText, type Locale, type Restaurant } from "@/lib/data";
import { LanguageSwitcher } from "./language-switcher";
import { RestaurantSeal } from "./restaurant-seal";

/** Cabecera sin foto de la carta filtrada (Figma P5 8:6123): sello, nombre e idioma. */
export function CompactHeader({
  restaurant,
  locale,
}: {
  restaurant: Restaurant;
  locale: Locale;
}) {
  const type = localizedText(restaurant.type, locale);

  return (
    <header className="flex min-h-22 items-center gap-3 p-4">
      <RestaurantSeal monogram={restaurant.monogram} logo={restaurant.logo} className="size-11" />
      <div className="min-w-0 flex-1">
        {type && <p className="text-caption text-text-secondary uppercase">{type}</p>}
        <h1 className="font-display text-display text-text">{restaurant.name}</h1>
      </div>
      <LanguageSwitcher slug={restaurant.slug} />
    </header>
  );
}
