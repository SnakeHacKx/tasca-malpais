import type { ComponentProps } from "react";
import { buttonClassName, type ButtonVariant } from "./button";

/** Enlace con aspecto de botón. */
export function ButtonLink({
  variant,
  className = "",
  ...props
}: ComponentProps<"a"> & { variant: ButtonVariant }) {
  return <a className={`${buttonClassName(variant)} ${className}`} {...props} />;
}
