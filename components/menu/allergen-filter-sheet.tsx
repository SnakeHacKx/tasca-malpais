import Image from "next/image";
import { SlidersHorizontal, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { ALLERGENS, type AllergenId } from "@/lib/data";

/** Botón fijo de la barra que abre el filtro (Figma 15:3474; con contador, 15:3468). */
export function AllergenFilterButton({ count, onClick }: { count: number; onClick: () => void }) {
  const t = useTranslations("menu.filter");

  return (
    <button
      type="button"
      aria-haspopup="dialog"
      // Más descriptivo que el texto visible, y lo contiene.
      aria-label={count > 0 ? t("buttonLabelCount", { count }) : t("buttonLabel")}
      onClick={onClick}
      className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-3 text-small whitespace-nowrap text-primary"
    >
      <SlidersHorizontal aria-hidden="true" size={20} strokeWidth={1.5} />
      {count > 0 ? t("buttonCount", { count }) : t("button")}
    </button>
  );
}

/** Contenido de la hoja del filtro de alérgenos (Figma P4 8:6059). */
export function AllergenFilterSheet({
  selected,
  titleId,
  onToggle,
  onClear,
  onApply,
  onClose,
}: {
  /** Alérgenos marcados, todavía sin aplicar. */
  selected: readonly AllergenId[];
  /** Id del título de la hoja. */
  titleId: string;
  onToggle: (id: AllergenId) => void;
  onClear: () => void;
  onApply: () => void;
  onClose: () => void;
}) {
  const t = useTranslations("menu.filter");
  const tAllergens = useTranslations("allergens");

  return (
    <div className="flex flex-col">
      <div className="flex flex-col gap-4 px-4 pb-3">
        <div className="flex items-center justify-between gap-3">
          <h2 id={titleId} className="font-display text-h1 text-text">
            {t("title")}
          </h2>
          <button
            type="button"
            data-autofocus
            aria-label={t("close")}
            onClick={onClose}
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border bg-surface text-text"
          >
            <X aria-hidden="true" size={24} strokeWidth={1.5} />
          </button>
        </div>
        <ul className="grid grid-cols-2 gap-x-3 gap-y-2">
          {ALLERGENS.map(({ id, icon }) => {
            const isSelected = selected.includes(id);
            return (
              // Opción de alérgeno (Figma 15:2926).
              <li key={id} className="flex">
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onToggle(id)}
                  className={`flex min-h-16 w-full scroll-mb-24 cursor-pointer items-center gap-2 rounded-lg border px-3 text-left text-small ${
                    isSelected
                      ? "border-primary bg-primary/8 text-primary"
                      : "border-border bg-surface text-text"
                  }`}
                >
                  {/* Sin carga diferida: en un iPhone se quedaban en blanco dentro de la hoja. */}
                  <Image src={icon} alt="" width={24} height={24} loading="eager" />
                  {tAllergens(id)}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      {/* Fijo al pie de la hoja: se aplica sin desplazar la lista hasta el final. */}
      <div className="sticky bottom-0 flex gap-4 border-t border-border bg-surface px-4 pt-4 pb-6">
        <button
          type="button"
          onClick={onClear}
          className="min-h-12 w-25 shrink-0 cursor-pointer rounded-lg text-small text-primary"
        >
          {t("clear")}
        </button>
        <button
          type="button"
          onClick={onApply}
          className="min-h-12 flex-1 cursor-pointer rounded-lg bg-primary px-4 text-small text-surface"
        >
          {t("apply")}
        </button>
      </div>
    </div>
  );
}
