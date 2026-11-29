import Image from "next/image";
import { Mountain } from "lucide-react";
import type { Locale, Restaurant } from "@/lib/data";
import { LanguageSwitcher } from "./language-switcher";
import { OpenStatus } from "./open-status";

/** Portada de la carta (Figma 8:5106): foto, selector de idioma, sello, nombre y horario. */
export function RestaurantHero({
  restaurant,
  locale,
}: {
  restaurant: Restaurant;
  locale: Locale;
}) {
  return (
    <header className="relative flex h-60 flex-col justify-end gap-2 p-4">
      <Image
        src={restaurant.coverImage}
        alt=""
        fill
        priority
        sizes="(min-width: 512px) 512px, 100vw"
        className="object-cover"
      />
      {/* Degradado de lectura para el texto sobre la foto. */}
      <div className="absolute inset-0 bg-linear-to-b from-black/0 via-black/8 via-35% to-black/80" />
      <div className="absolute top-4 right-5">
        <LanguageSwitcher slug={restaurant.slug} />
      </div>
      <div className="relative flex items-center gap-3">
        <div
          aria-hidden="true"
          className="flex size-12 shrink-0 flex-col items-center justify-center rounded-full border border-border bg-bg"
        >
          <Mountain className="size-6 text-primary" />
          <span className="text-monogram text-text">{restaurant.monogram}</span>
        </div>
        <div className="min-w-0 flex-1 text-surface">
          <p className="text-caption uppercase">{restaurant.type[locale]}</p>
          <h1 className="font-display text-display">{restaurant.name}</h1>
        </div>
      </div>
      <div className="relative">
        <OpenStatus openingHours={restaurant.openingHours} timezone={restaurant.timezone} />
      </div>
    </header>
  );
}
