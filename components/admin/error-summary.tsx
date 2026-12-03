import type { Ref } from "react";
import { CircleAlert } from "lucide-react";

/** Resumen de errores de un formulario (Figma 11:6294). Sin errores no pinta nada. */
export function ErrorSummary({
  errors,
  ref,
}: {
  errors: { key: string; message: string }[];
  ref?: Ref<HTMLDivElement>;
}) {
  if (errors.length === 0) return null;

  return (
    <div
      ref={ref}
      role="alert"
      tabIndex={-1}
      className="flex gap-2 rounded-lg border border-error bg-surface p-3 text-error"
    >
      <CircleAlert
        aria-hidden="true"
        size={18}
        strokeWidth={1.6}
        absoluteStrokeWidth
        className="shrink-0"
      />
      <ul className="flex min-w-0 flex-col gap-1 text-small font-normal">
        {errors.map(({ key, message }) => (
          <li key={key}>{message}</li>
        ))}
      </ul>
    </div>
  );
}
