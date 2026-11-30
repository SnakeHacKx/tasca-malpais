import { useId, type ComponentProps } from "react";

/** Campo con etiqueta (Figma 15:3984, estados normal y foco). */
export function TextField({
  label,
  ...props
}: Omit<ComponentProps<"input">, "id" | "className"> & { label: string }) {
  const id = useId();

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-small text-text">
        {label}
      </label>
      {/* El anillo interior completa los 2 px del foco sin mover el texto. */}
      <input
        id={id}
        className="h-12 w-full rounded-lg border border-border bg-surface px-3 text-input text-text outline-hidden placeholder:text-text-secondary focus:border-primary focus:inset-ring focus:inset-ring-primary"
        {...props}
      />
    </div>
  );
}
