import type { ComponentProps } from "react";
import { Check } from "lucide-react";

/** Casilla de selección con etiqueta (Figma 15:3976). Toda la fila es pulsable. */
export function Checkbox({
  label,
  ...props
}: Omit<ComponentProps<"input">, "type" | "className"> & { label: string }) {
  return (
    <label className="flex min-h-11 min-w-0 cursor-pointer items-center gap-2.5">
      <span className="relative size-5.5 shrink-0">
        <input
          {...props}
          type="checkbox"
          className="peer block size-5.5 cursor-pointer scroll-mt-24 scroll-mb-62 appearance-none rounded-sm border border-border bg-surface checked:border-primary checked:bg-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        />
        {/* En Figma la marca va en el color del texto. */}
        <Check
          aria-hidden="true"
          size={16}
          strokeWidth={1.6}
          absoluteStrokeWidth
          className="pointer-events-none absolute inset-0 m-auto hidden text-text peer-checked:block"
        />
      </span>
      <span className="min-w-0 text-small text-text">{label}</span>
    </label>
  );
}
