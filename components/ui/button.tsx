import type { ComponentProps } from "react";

const VARIANTS = {
  primary: "bg-primary text-surface",
  secondary: "border border-primary bg-surface text-primary",
} as const;

export type ButtonVariant = keyof typeof VARIANTS;

/** Aspecto del botón de 48 px (Figma 15:3932). Los iconos heredan el color del texto. */
export const buttonClassName = (variant: ButtonVariant) =>
  `flex min-h-12 w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-center text-small ${VARIANTS[variant]}`;

export function Button({
  variant = "primary",
  type = "button",
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: ButtonVariant }) {
  return (
    <button
      type={type}
      className={`cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${buttonClassName(variant)} ${className}`}
      {...props}
    />
  );
}
