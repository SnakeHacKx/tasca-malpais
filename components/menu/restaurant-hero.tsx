import Image from "next/image";
import { localizedText, type Locale, type Restaurant } from "@/lib/data";
import { LanguageSwitcher } from "./language-switcher";
import { OpenStatus } from "./open-status";
import { RestaurantSeal } from "./restaurant-seal";

/** Portada de la carta (Figma 8:5106): foto, selector de idioma, sello, nombre y horario. */
export function RestaurantHero({
  restaurant,
  locale,
}: {
  restaurant: Restaurant;
  locale: Locale;
}) {
  const type = localizedText(restaurant.type, locale);

  return (
    <header className="relative flex h-60 flex-col justify-end gap-2 p-4">
      <Image
        src={restaurant.coverImage}
        alt=""
        fill
        preload
        sizes="(min-width: 512px) 512px, 100vw"
        className="object-cover"
      />
      {/* Degradado de lectura para el texto sobre la foto. */}
      <div className="absolute inset-0 bg-linear-to-b from-black/0 via-black/8 via-35% to-black/80" />
      <div className="absolute top-4 right-5">
        <LanguageSwitcher slug={restaurant.slug} />
      </div>
      <div className="relative flex items-center gap-3">
        <RestaurantSeal monogram={restaurant.monogram} logo={restaurant.logo} className="size-12" />
        <div className="min-w-0 flex-1 text-surface">
          {type && <p className="text-caption uppercase">{type}</p>}
          <h1 className="font-display text-display">{restaurant.name}</h1>
        </div>
      </div>
      <div className="relative">
        <OpenStatus openingHours={restaurant.openingHours} timezone={restaurant.timezone} />
      </div>
    </header>
  );
}
