import type { Category, Dish, MenuSnapshot, Restaurant } from "./types";

/** El almacenamiento está lleno: no se ha guardado nada. */
export class StorageFullError extends Error {
  constructor(options?: ErrorOptions) {
    super("Storage is full", options);
    this.name = "StorageFullError";
  }
}

/**
 * Único punto de acceso de la UI a los datos de la carta.
 * Fase 1: `LocalMenuRepository` (seed + localStorage). Fase 2: implementación con Supabase.
 */
export interface MenuRepository {
  /** Carta completa de un restaurante, o `null` si el slug no existe. */
  getMenu(slug: string): Promise<MenuSnapshot | null>;
  saveRestaurant(restaurant: Restaurant): Promise<void>;
  /** Crea o actualiza por `id`. */
  saveCategory(category: Category): Promise<void>;
  deleteCategory(restaurantId: string, id: string): Promise<void>;
  /** Crea o actualiza por `id`. */
  saveDish(dish: Dish): Promise<void>;
  deleteDish(restaurantId: string, id: string): Promise<void>;
}
