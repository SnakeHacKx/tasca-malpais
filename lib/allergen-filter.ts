import { ALLERGENS } from "./data/allergens";
import type { AllergenId, Dish } from "./data/types";

/** Un plato se ve si no contiene ninguno de los alérgenos excluidos. */
export function isDishVisible(dish: Dish, excluded: ReadonlySet<AllergenId>): boolean {
  return !dish.allergens.some((id) => excluded.has(id));
}

/**
 * Lee lo guardado: descarta lo que no sea un array de ids válidos y deduplica.
 * Devuelve los ids en el orden de `ALLERGENS`.
 */
export function parseExcluded(raw: string | null): AllergenId[] {
  if (raw === null) return [];
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(value)) return [];
  return ALLERGENS.map(({ id }) => id).filter((id) => value.includes(id));
}

/** Clave de sessionStorage, por restaurante. */
export const allergenFilterKey = (slug: string) => `tasca:v1:allergen-filter:${slug}`;
