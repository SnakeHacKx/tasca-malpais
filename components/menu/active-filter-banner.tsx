import { SlidersHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";
import type { AllergenId } from "@/lib/data";

/** Aviso de filtro activo con su botón para quitarlo (Figma P5 8:6135). */
export function ActiveFilterBanner({
  excluded,
  onRemove,
}: {
  excluded: readonly AllergenId[];
  onRemove: () => void;
}) {
  const t = useTranslations("menu.filter");
  const tAllergens = useTranslations("allergens");

  return (
    <div className="px-4 py-2">
      <div className="flex min-h-12 items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-primary">
        <SlidersHorizontal aria-hidden="true" size={20} strokeWidth={1.5} className="shrink-0" />
        <p className="min-w-0 flex-1 text-small">
          {t("active", { allergens: excluded.map((id) => tAllergens(id)).join(", ") })}
          {" · "}
          {/* El `after` amplía la zona pulsable a 44 px sin separar el texto. */}
          <button
            type="button"
            onClick={onRemove}
            className="relative cursor-pointer after:absolute after:-inset-x-3 after:-inset-y-3.5"
          >
            {t("remove")}
          </button>
        </p>
      </div>
    </div>
  );
}
