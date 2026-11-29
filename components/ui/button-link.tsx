import type { ComponentProps } from "react";

const VARIANTS = {
  primary: "bg-primary text-surface",
  secondary: "border border-primary bg-surface text-primary",
} as const;

/** Enlace con aspecto de botón de 48 px (Figma 15:3932). Los iconos heredan el color del texto. */
export function ButtonLink({
  variant,
  className = "",
  ...props
}: ComponentProps<"a"> & { variant: keyof typeof VARIANTS }) {
  return (
    <a
      className={`flex min-h-12 w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-center text-small ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}
