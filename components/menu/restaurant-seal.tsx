import { Mountain } from "lucide-react";

/** Sello del restaurante: montaña e iniciales (Figma 8:5118). */
export function RestaurantSeal({
  monogram,
  className,
}: {
  monogram: string;
  /** Tamaño del círculo. */
  className: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`flex shrink-0 flex-col items-center justify-center rounded-full border border-border bg-bg ${className}`}
    >
      <Mountain className="size-6 text-primary" />
      <span className="text-monogram text-text">{monogram}</span>
    </div>
  );
}
