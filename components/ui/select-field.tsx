import type { ComponentProps } from "react";
import { ChevronDown } from "lucide-react";
import { Field } from "./text-field";

/** Selector nativo con etiqueta (Figma 15:3984, estado selector). */
export function SelectField({
  label,
  error,
  placeholder,
  options,
  value,
  ...props
}: Omit<ComponentProps<"select">, "id" | "className" | "value" | "children"> & {
  label: string;
  error?: string;
  /** Texto mientras no se ha elegido nada (`value` vacío). */
  placeholder: string;
  options: readonly { value: string; label: string }[];
  value: string;
}) {
  return (
    <Field label={label} error={error}>
      {({ className, ...control }) => (
        <div className="relative">
          <select
            {...props}
            {...control}
            value={value}
            className={`h-12 cursor-pointer appearance-none truncate pr-10 ${className} ${value ? "" : "text-text-secondary!"}`}
          >
            <option value="" disabled>
              {placeholder}
            </option>
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden="true"
            size={18}
            strokeWidth={1.6}
            absoluteStrokeWidth
            className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-text"
          />
        </div>
      )}
    </Field>
  );
}
