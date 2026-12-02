import type { ComponentProps } from "react";

const VARIANTS = {
  primary: "bg-primary text-surface",
  secondary: "border border-primary bg-surface text-primary",
  danger: "bg-error text-surface",
} as const;

export type ButtonVariant = keyof typeof VARIANTS;

/**
 * Aspecto del botón de 48 px (Figma 15:3932). Los iconos heredan el color del texto.
 * `large`: el texto de los botones de un diálogo (Figma 11:6573).
 */
export const buttonClassName = (variant: ButtonVariant, large = false) =>
  `flex min-h-12 w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-center ${
    large ? "text-body font-semibold" : "text-small"
  } ${VARIANTS[variant]}`;

export function Button({
  variant = "primary",
  type = "button",
  large,
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: ButtonVariant; large?: boolean }) {
  return (
    <button
      type={type}
      className={`cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${buttonClassName(variant, large)} ${className}`}
      {...props}
    />
  );
}
