import Image from "next/image";
import { Mountain } from "lucide-react";

/** Sello del restaurante: su logo o, si no tiene, montaña e iniciales (Figma 8:5118; a 80 px, 11:5961). */
export function RestaurantSeal({
  monogram,
  logo,
  className,
  mountainWidth,
}: {
  monogram: string;
  logo?: string;
  /** Tamaño del círculo. */
  className: string;
  /** Montaña de los sellos grandes (40 en el login, 32 en el panel). Sin él, el icono pequeño. */
  mountainWidth?: number;
}) {
  return (
    <div
      aria-hidden="true"
      // El logo va sobre blanco, para que no se note el fondo de un logo sin transparencia.
      className={`flex shrink-0 flex-col items-center justify-center rounded-full border border-border ${logo ? "bg-surface" : "bg-bg"} ${mountainWidth ? "gap-0.5" : ""} ${className}`}
    >
      {logo ? (
        // Al 70 %, la caja cabe en el círculo: el logo se ve entero sea cual sea su forma.
        <Image
          src={logo}
          alt=""
          width={80}
          height={80}
          loading="eager"
          className="size-[70%] object-contain"
        />
      ) : (
        <>
          {mountainWidth ? (
            <Image
              src="/icons/brand/mountain.svg"
              alt=""
              width={mountainWidth}
              height={mountainWidth * 0.84}
              loading="eager"
            />
          ) : (
            <Mountain className="size-6 text-primary" />
          )}
          <span className="text-monogram text-text">{monogram}</span>
        </>
      )}
    </div>
  );
}
