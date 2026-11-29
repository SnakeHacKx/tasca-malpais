import { useTranslations } from "next-intl";

/** Estado sin ningún plato visible con el filtro (Figma P6 8:6316). */
export function NoResults({ onRemove }: { onRemove: () => void }) {
  const t = useTranslations("menu.filter");

  return (
    <div className="flex flex-col items-center gap-6 px-8 pt-20 pb-8 text-center">
      {/* Plato vacío (Figma 8:6317): dos círculos. */}
      <div aria-hidden="true" className="relative h-24 w-32">
        <span className="absolute top-1 left-5 size-22 rounded-full border-[1.5px] border-text-secondary" />
        <span className="absolute top-4 left-8 size-16 rounded-full border-[1.5px] border-text-secondary" />
      </div>
      <div className="flex flex-col gap-3">
        <h2 className="text-h2 text-text">{t("emptyTitle")}</h2>
        <p className="text-body text-text-secondary">{t("emptyHelp")}</p>
      </div>
      <button
        type="button"
        onClick={onRemove}
        className="min-h-12 w-57.5 cursor-pointer rounded-lg bg-primary px-4 text-small text-surface"
      >
        {t("emptyAction")}
      </button>
    </div>
  );
}
