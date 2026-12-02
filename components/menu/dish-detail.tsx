import Image from "next/image";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useSheetDragHandle } from "@/components/ui/bottom-sheet";
import {
  ALLERGEN_ICONS,
  dishImageSrc,
  localizedText,
  type AllergenId,
  type Dish,
  type Locale,
} from "@/lib/data";
import { formatPrice } from "@/lib/format";
import { DishBadge } from "./dish-card";

/** Contenido de la hoja de detalle de un plato (Figma P3 8:5783). */
export function DishDetail({
  dish,
  locale,
  titleId,
  onClose,
}: {
  dish: Dish;
  locale: Locale;
  /** Id del nombre del plato, que da título a la hoja. */
  titleId: string;
  onClose: () => void;
}) {
  const t = useTranslations("menu.detail");
  const dragHandle = useSheetDragHandle();
  const description = localizedText(dish.description, locale);

  return (
    <div className="flex flex-col gap-6 px-4 pb-6">
      {/* Arrastrar la foto hacia abajo cierra la hoja. */}
      <div {...dragHandle} className="relative aspect-4/3 w-full overflow-hidden rounded-xl">
        {/* Decorativa: el nombre del plato va justo debajo. */}
        <Image
          src={dishImageSrc(dish)}
          alt=""
          fill
          sizes="(min-width: 32rem) 30rem, calc(100vw - 2rem)"
          className="object-cover"
        />
        <button
          type="button"
          data-autofocus
          aria-label={t("close")}
          onClick={onClose}
          className="absolute top-3 right-3 flex size-11 cursor-pointer items-center justify-center rounded-full border border-border bg-surface text-text"
        >
          <X aria-hidden="true" size={24} strokeWidth={1.5} />
        </button>
      </div>
      <div className="flex flex-col items-start gap-3">
        <DishBadge dish={dish} />
        <div className="flex w-full items-baseline justify-between gap-3">
          <h2 id={titleId} className="text-h2 text-text">
            {localizedText(dish.name, locale)}
          </h2>
          <p className="text-price whitespace-nowrap text-text">
            {formatPrice(dish.priceCents, locale)}
          </p>
        </div>
        {description && <p className="text-body text-text-secondary">{description}</p>}
      </div>
      <AllergenList ids={dish.allergens} />
    </div>
  );
}

function AllergenList({ ids }: { ids: AllergenId[] }) {
  const t = useTranslations("menu.detail");
  const tAllergens = useTranslations("allergens");

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-h2 text-text">{t("allergens")}</h3>
      {ids.length === 0 ? (
        <p className="text-body text-text-secondary">{t("noAllergens")}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {ids.map((id) => (
            // Fila de alérgeno (Figma 15:2917).
            <li key={id} className="flex min-h-11 items-center gap-3">
              {/* Sin carga diferida: en un iPhone se quedaban en blanco dentro de la hoja. */}
              <Image
                src={ALLERGEN_ICONS.get(id)!}
                alt=""
                width={24}
                height={24}
                loading="eager"
              />
              <span className="text-body text-text-secondary">{tAllergens(id)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
