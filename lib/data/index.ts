import { LocalMenuRepository } from "./local-repository";
import type { MenuRepository } from "./menu-repository";
import { SEEDS } from "./seed";

export {
  CategoryNotEmptyError,
  StorageFullError,
  type MenuRepository,
} from "./menu-repository";
export * from "./types";
export { ALLERGENS, ALLERGEN_ICONS } from "./allergens";
export type { Allergen } from "./allergens";
export { localizedText } from "./localized";
export { DISH_PLACEHOLDER, dishImageSrc } from "./dish-image";

/** Slugs de los restaurantes conocidos; los usa `generateStaticParams` de las rutas. */
export async function listRestaurantSlugs(): Promise<string[]> {
  return Object.keys(SEEDS);
}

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
