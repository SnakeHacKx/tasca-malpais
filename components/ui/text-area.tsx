import type { ComponentProps } from "react";
import { Field } from "./text-field";

/** Área de texto con etiqueta (Figma 26:12). */
export function TextArea({
  label,
  ...props
}: Omit<ComponentProps<"textarea">, "id" | "className"> & { label: string }) {
  return (
    <Field label={label}>
      {({ className, ...control }) => (
        <textarea {...props} {...control} className={`block h-19 resize-none py-0.5 ${className}`} />
      )}
    </Field>
  );
}
