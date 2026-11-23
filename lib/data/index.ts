import { LocalMenuRepository } from "./local-repository";
import type { MenuRepository } from "./menu-repository";

export type { MenuRepository } from "./menu-repository";
export * from "./types";
export { ALLERGENS } from "./allergens";
export type { Allergen } from "./allergens";

let browserInstance: MenuRepository | undefined;

/**
 * Único punto por el que la UI obtiene el repositorio.
 * En el navegador es un singleton (conserva el fallback en memoria); en el servidor se crea
 * uno nuevo por llamada para no compartir estado entre peticiones. Para pasar a Supabase
 * basta con devolver aquí otra implementación.
 */
export function getMenuRepository(): MenuRepository {
  if (typeof window === "undefined") return new LocalMenuRepository(null);
  browserInstance ??= new LocalMenuRepository();
  return browserInstance;
}
