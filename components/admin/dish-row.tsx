import Image from "next/image";
import { useTranslations } from "next-intl";
import type { Dish, Locale } from "@/lib/data";
import { formatPrice } from "@/lib/format";

/** Fila de un plato en el panel (Figma 15:3957). No es pulsable. */
export function DishRow({ dish, locale }: { dish: Dish; locale: Locale }) {
  const t = useTranslations("admin.dishes");

  return (
    <article className="flex min-h-25 items-start gap-3 rounded-xl bg-surface p-3">
      {/* Decorativa: el nombre del plato va justo al lado. */}
      <Image
        src={dish.image}
        alt=""
        width={48}
        height={48}
        className="size-12 shrink-0 rounded-lg object-cover"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <h3 className="text-body font-medium text-text">{dish.name[locale]}</h3>
        <div className="flex items-center justify-between gap-2">
          <p className="text-small whitespace-nowrap text-text-secondary">
            {formatPrice(dish.priceCents, locale)}
          </p>
          <p
            className={`text-small font-normal ${dish.available ? "text-secondary" : "text-muted"}`}
          >
            {t(dish.available ? "available" : "soldOut")}
          </p>
        </div>
      </div>
    </article>
  );
}
