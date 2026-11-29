import Image from "next/image";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { ALLERGENS, type AllergenId, type Dish, type Locale } from "@/lib/data";
import { formatPrice } from "@/lib/format";

/** Iconos de alérgeno visibles en la tarjeta; el resto se resume en "+N". */
const MAX_ALLERGEN_ICONS = 3;

const ALLERGEN_ICONS = new Map(ALLERGENS.map(({ id, icon }) => [id, icon]));

/** Tarjeta de plato (Figma 15:3876): normal, recomendado y agotado. No es clicable (spec 03). */
export function DishCard({ dish, locale }: { dish: Dish; locale: Locale }) {
  const t = useTranslations("menu");

  return (
    <article
      className={`flex items-start gap-3 rounded-xl bg-surface p-3 ${dish.available ? "" : "opacity-50"}`}
    >
      {/* Decorativa: el nombre del plato va justo al lado. */}
      <Image
        src={dish.image}
        alt=""
        width={96}
        height={96}
        className="size-24 shrink-0 rounded-lg object-cover"
      />
      <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
        {/* En Figma los estados son excluyentes: un plato agotado no se anuncia como recomendado. */}
        {!dish.available ? (
          <Badge tone="neutral">{t("soldOut")}</Badge>
        ) : (
          dish.recommended && <Badge tone="secondary">{t("recommended")}</Badge>
        )}
        <h3 className="text-h2 text-text">{dish.name[locale]}</h3>
        <p className="text-body text-text-secondary">{dish.description[locale]}</p>
        <div className="flex min-h-6 w-full items-center justify-between gap-2">
          <p className="text-price whitespace-nowrap text-text">
            {formatPrice(dish.priceCents, locale)}
          </p>
          <AllergenIcons ids={dish.allergens} />
        </div>
      </div>
    </article>
  );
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
