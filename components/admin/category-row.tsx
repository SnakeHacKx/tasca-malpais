import type { KeyboardEvent } from "react";
import { GripVertical, Pencil } from "lucide-react";
import { useTranslations } from "next-intl";
import { localizedText, type Category, type Locale } from "@/lib/data";
import type { DragHandleProps } from "./use-drag-reorder";

const ICON = { "aria-hidden": true, size: 20, strokeWidth: 1.6, absoluteStrokeWidth: true } as const;

/* El margen de scroll evita que, al recibir el foco, quede tapado por la barra y el aviso. */
const ACTION =
  "flex w-11 shrink-0 scroll-mb-36 items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary";

/** Tarjeta de una categoría en el panel (Figma 11:6585, con asa de arrastre). */
export function CategoryRow({
  category,
  locale,
  dragging,
  handleProps,
  helpId,
  onStep,
  onEdit,
}: {
  category: Category;
  locale: Locale;
  /** Se está arrastrando: se resalta. */
  dragging: boolean;
  handleProps: DragHandleProps;
  /** id del texto que explica cómo mover. */
  helpId: string;
  /** Mover una posición con el teclado. */
  onStep: (delta: -1 | 1) => void;
  onEdit: () => void;
}) {
  const t = useTranslations("admin.categories");
  const name = localizedText(category.name, locale);

  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    // Las flechas mueven la categoría, no la página.
    event.preventDefault();
    onStep(event.key === "ArrowUp" ? -1 : 1);
  }

  return (
    <article
      className={`flex min-h-22 gap-1 rounded-xl border-2 bg-surface px-0.5 ${
        dragging ? "border-primary/50 shadow-bar" : "border-transparent"
      }`}
    >
      {/* `touch-none`: deslizar sobre el asa arrastra la tarjeta en vez de desplazar la página. */}
      <button
        type="button"
        data-handle
        aria-label={t("move", { name })}
        aria-describedby={helpId}
        onKeyDown={onKeyDown}
        onContextMenu={(event) => event.preventDefault()}
        {...handleProps}
        className={`${ACTION} touch-none select-none text-muted [-webkit-touch-callout:none] ${
          dragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        <GripVertical {...ICON} />
      </button>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 py-3 wrap-break-word">
        <p lang="es" className="text-body font-medium text-text">
          {category.name.es}
        </p>
        {category.name.en && (
          <p lang="en" className="text-small font-normal text-text-secondary">
            {category.name.en}
          </p>
        )}
      </div>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={t("edit", { name })}
        onClick={onEdit}
        className={`${ACTION} cursor-pointer text-primary`}
      >
        <Pencil {...ICON} />
      </button>
    </article>
  );
}
