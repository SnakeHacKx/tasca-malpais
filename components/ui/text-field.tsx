import { useId, type ComponentProps, type ReactNode } from "react";

/** Aspecto y atributos comunes de un control dentro de `Field`. */
export interface FieldControlProps {
  id: string;
  className: string;
  "aria-invalid": true | undefined;
  "aria-describedby": string | undefined;
}

/**
 * Aspecto de la caja de un control. El anillo interior completa los 2 px del foco sin mover
 * el texto. Los márgenes de scroll evitan que el campo enfocado quede tapado por la cabecera
 * o las barras.
 */
export const controlClassName = (invalid: boolean) =>
  `w-full scroll-mt-24 scroll-mb-62 rounded-lg border bg-surface px-3 text-input text-text outline-hidden placeholder:text-text-secondary focus:inset-ring ${
    invalid
      ? "border-error focus:inset-ring-error"
      : "border-border focus:border-primary focus:inset-ring-primary"
  }`;

/** Etiqueta, control y mensaje de error (Figma 15:3984). */
export function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: (control: FieldControlProps) => ReactNode;
}) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-small text-text">
        {label}
      </label>
      {children({
        id,
        className: controlClassName(Boolean(error)),
        "aria-invalid": error ? true : undefined,
        "aria-describedby": error ? errorId : undefined,
      })}
      {error && (
        <p id={errorId} className="text-small font-normal text-error">
          {error}
        </p>
      )}
    </div>
  );
}

/** Campo de una línea (Figma 15:3984: normal, foco y error). */
export function TextField({
  label,
  error,
  ...props
}: Omit<ComponentProps<"input">, "id" | "className"> & { label: string; error?: string }) {
  return (
    <Field label={label} error={error}>
      {({ className, ...control }) => (
        <input {...props} {...control} className={`h-12 ${className}`} />
      )}
    </Field>
  );
}
