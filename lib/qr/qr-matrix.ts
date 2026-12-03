import { create } from "qrcode";

/** Módulos del QR (true = oscuro), nivel H, sin zona de silencio. */
export function qrMatrix(text: string): boolean[][] {
  // Nivel H: el código se sigue leyendo con el sello encima.
  const { modules } = create(text, { errorCorrectionLevel: "H" });
  return Array.from({ length: modules.size }, (_, row) =>
    Array.from({ length: modules.size }, (_, column) => Boolean(modules.get(row, column))),
  );
}
