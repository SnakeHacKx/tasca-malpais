import { RestaurantSeal } from "@/components/menu/restaurant-seal";

/** Módulos de margen blanco que necesitan los lectores alrededor del código. */
const QUIET_ZONE = 4;

/** Código QR de la carta con el sello del restaurante en el centro (Figma 11:6707). */
export function MenuQr({
  matrix,
  label,
  monogram,
  logo,
}: {
  matrix: boolean[][];
  /** Nombre accesible. */
  label: string;
  monogram: string;
  logo?: string;
}) {
  const side = matrix.length + QUIET_ZONE * 2;
  const path = matrix
    .flatMap((row, y) =>
      row.map((dark, x) => (dark ? `M${x + QUIET_ZONE} ${y + QUIET_ZONE}h1v1h-1z` : "")),
    )
    .join("");

  return (
    <div role="img" aria-label={label} className="relative size-61.5 max-w-full">
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${side} ${side}`}
        shapeRendering="crispEdges"
        className="size-full bg-surface fill-text"
      >
        <path d={path} />
      </svg>
      {/* 36 px sobre un código de unos 200: por debajo del 20 % que tolera la corrección H. */}
      <div className="absolute top-1/2 left-1/2 flex size-9 -translate-1/2 items-center justify-center rounded-full bg-surface">
        <RestaurantSeal monogram={monogram} logo={logo} className="size-7" mountainWidth={14} />
      </div>
    </div>
  );
}
