import Image from "next/image";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import {
  ALLERGEN_ICONS,
  dishImageSrc,
  localizedText,
  type AllergenId,
  type Dish,
  type Locale,
} from "@/lib/data";
import { formatPrice } from "@/lib/format";

/** Iconos de alérgeno visibles en la tarjeta; el resto se resume en "+N". */
const MAX_ALLERGEN_ICONS = 3;

/** Tarjeta de plato (Figma 15:3876): normal, recomendado y agotado. Toda ella abre el detalle. */
export function DishCard({
  dish,
  locale,
  onSelect,
}: {
  dish: Dish;
  locale: Locale;
  onSelect: () => void;
}) {
  const name = localizedText(dish.name, locale);
  const description = localizedText(dish.description, locale);

  return (
    <article
      className={`relative flex items-start gap-3 rounded-xl bg-surface p-3 ${dish.available ? "" : "opacity-50"}`}
    >
      {/* Decorativa: el nombre del plato va justo al lado. */}
      <Image
        src={dishImageSrc(dish)}
        alt=""
        width={96}
        height={96}
        className="size-24 shrink-0 rounded-lg object-cover"
      />
      <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
        <DishBadge dish={dish} />
        <h3 className="text-h2 text-text">{name}</h3>
        {description && <p className="text-body text-text-secondary">{description}</p>}
        <div className="flex min-h-6 w-full items-center justify-between gap-2">
          <p className="text-price whitespace-nowrap text-text">
            {formatPrice(dish.priceCents, locale)}
          </p>
          <AllergenIcons ids={dish.allergens} />
        </div>
      </div>
      {/* Cubre la tarjeta: así el nombre accesible es solo el del plato y el h3 sigue siendo h3. */}
      <button
        type="button"
        aria-label={name}
        aria-haspopup="dialog"
        onClick={onSelect}
        className="absolute inset-0 cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-primary"
      />
    </article>
  );
}

/** Etiqueta de estado del plato, común a la tarjeta y al detalle. */
export function DishBadge({ dish }: { dish: Dish }) {
  const t = useTranslations("menu");

  // En Figma los estados son excluyentes: un plato agotado no se anuncia como recomendado.
  if (!dish.available) return <Badge tone="neutral">{t("soldOut")}</Badge>;
  if (dish.recommended) return <Badge tone="secondary">{t("recommended")}</Badge>;
  return null;
}

function AllergenIcons({ ids }: { ids: AllergenId[] }) {
  const t = useTranslations("menu");
  const tAllergens = useTranslations("allergens");
  const hidden = ids.length - MAX_ALLERGEN_ICONS;

  if (ids.length === 0) return null;

  return (
    <ul className="flex h-6 items-center gap-1">
      {ids.slice(0, MAX_ALLERGEN_ICONS).map((id) => (
        <li key={id} className="size-6 shrink-0">
          <Image
            src={ALLERGEN_ICONS.get(id)!}
            alt={tAllergens(id)}
            title={tAllergens(id)}
            width={24}
            height={24}
          />
        </li>
      ))}
      {hidden > 0 && (
        // El chip "+N" no está en Figma: se compone con la misma píldora de las etiquetas.
        <li className="flex">
          <Badge tone="neutral">
            <span aria-hidden="true">+{hidden}</span>
            <span className="sr-only">{t("allergenMore", { count: hidden })}</span>
          </Badge>
        </li>
      )}
    </ul>
  );
}
