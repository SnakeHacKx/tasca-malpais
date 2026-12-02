import Image from "next/image";
import { useTranslations } from "next-intl";
import { Switch } from "@/components/ui/switch";
import { Link } from "@/i18n/navigation";
import { dishImageSrc, localizedText, type Dish, type Locale } from "@/lib/data";
import { formatPrice } from "@/lib/format";

/** Fila de un plato en el panel (Figma 15:3957). Toda ella abre la edición, salvo el interruptor. */
export function DishRow({
  dish,
  href,
  locale,
  onAvailabilityChange,
}: {
  dish: Dish;
  /** Ruta de edición. */
  href: string;
  locale: Locale;
  onAvailabilityChange: (available: boolean) => void;
}) {
  const t = useTranslations("admin.dishes");
  const name = localizedText(dish.name, locale);

  return (
    <article className="relative flex min-h-25 items-start gap-3 rounded-xl bg-surface p-3">
      {/* Decorativa: el nombre del plato va justo al lado. */}
      <Image
        src={dishImageSrc(dish)}
        alt=""
        width={48}
        height={48}
        className="size-12 shrink-0 rounded-lg object-cover"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <h3 className="text-body font-medium text-text">{name}</h3>
        <div className="flex items-center justify-between gap-2">
          <p className="text-small whitespace-nowrap text-text-secondary">
            {formatPrice(dish.priceCents, locale)}
          </p>
          <div className="flex items-center gap-1.5">
            <p
              className={`text-small font-normal ${dish.available ? "text-secondary" : "text-muted"}`}
            >
              {t(dish.available ? "available" : "soldOut")}
            </p>
            <Switch
              checked={dish.available}
              label={t("availability", { name })}
              onChange={onAvailabilityChange}
              // Por encima del enlace de la fila. Al enfocarlo, no queda tapado por el botón,
              // el aviso y la barra (232 px).
              className="relative z-10 scroll-mb-58"
            />
          </div>
        </div>
      </div>
      {/* Cubre la fila: así el nombre accesible es solo el del plato y el h3 sigue siendo h3. */}
      <Link
        href={href}
        aria-label={name}
        className="absolute inset-0 scroll-mb-58 rounded-xl focus-visible:outline-2 focus-visible:outline-primary"
      />
    </article>
  );
}
