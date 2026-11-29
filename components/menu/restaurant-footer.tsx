import { MapPin, MessageCircle, Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { ButtonLink } from "@/components/ui/button-link";
import type { Locale, Restaurant } from "@/lib/data";

const NEW_TAB = { target: "_blank", rel: "noopener noreferrer" } as const;

/** Pie de la carta (Figma 8:5347): avisos, dirección, WhatsApp y reseña de Google. */
export function RestaurantFooter({
  restaurant,
  locale,
}: {
  restaurant: Restaurant;
  locale: Locale;
}) {
  const t = useTranslations("menu.footer");

  return (
    <footer className="flex flex-col gap-6 px-4 pt-6 pb-8">
      <div className="flex flex-col gap-2 text-caption text-text-secondary">
        <p>{restaurant.taxNote[locale]}</p>
        <p>{t("allergyNotice")}</p>
      </div>
      <address className="flex items-center gap-2 text-caption text-text-secondary not-italic">
        <MapPin aria-hidden="true" className="size-5 shrink-0" />
        {restaurant.address}
      </address>
      <div className="flex flex-col gap-3">
        <ButtonLink variant="primary" href={restaurant.whatsapp} {...NEW_TAB}>
          <MessageCircle aria-hidden="true" className="size-6 shrink-0" />
          {t("whatsapp")}
        </ButtonLink>
        <ButtonLink variant="secondary" href={restaurant.reviewUrl} {...NEW_TAB}>
          <Star aria-hidden="true" className="size-6 shrink-0" />
          {t("review")}
        </ButtonLink>
      </div>
    </footer>
  );
}
