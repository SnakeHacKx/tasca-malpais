import Image from "next/image";
import { Mountain } from "lucide-react";

/** Sello del restaurante: montaña e iniciales (Figma 8:5118; a 80 px, 11:5961). */
export function RestaurantSeal({
  monogram,
  className,
  large = false,
}: {
  monogram: string;
  /** Tamaño del círculo. */
  className: string;
  /** Montaña del sello de 80 px del login, más ancha que el icono pequeño. */
  large?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className={`flex shrink-0 flex-col items-center justify-center rounded-full border border-border bg-bg ${large ? "gap-0.5" : ""} ${className}`}
    >
      {large ? (
        <Image src="/icons/brand/mountain.svg" alt="" width={40} height={33.6} loading="eager" />
      ) : (
        <Mountain className="size-6 text-primary" />
      )}
      <span className="text-monogram text-text">{monogram}</span>
    </div>
  );
}
