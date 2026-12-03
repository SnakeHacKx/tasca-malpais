import {
  CategoryNotEmptyError,
  StorageFullError,
  type MenuRepository,
} from "./menu-repository";
import { SEEDS } from "./seed";
import type { Category, Dish, MenuSnapshot, Restaurant } from "./types";

const STORAGE_VERSION = 1;

export const menuStorageKey = (slug: string) => `tasca:v${STORAGE_VERSION}:menu:${slug}`;

interface StoredMenu {
  version: number;
  snapshot: MenuSnapshot;
}

function getBrowserStorage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    // Acceso denegado (modo privado, cookies bloqueadas).
    return null;
  }
}

function isSnapshot(value: unknown, slug: string): value is MenuSnapshot {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Partial<MenuSnapshot>;
  return (
    typeof v.restaurant === "object" &&
    v.restaurant !== null &&
    v.restaurant.slug === slug &&
    Array.isArray(v.categories) &&
    Array.isArray(v.dishes)
  );
}

function isQuotaExceeded(error: unknown): boolean {
  return error instanceof DOMException && error.name === "QuotaExceededError";
}

/**
 * Los datos guardados antes de que el seed tuviera logo toman el del seed. El logo no se
 * puede quitar, así que si falta es que nunca se eligió otro.
 */
function withSeedLogo(snapshot: MenuSnapshot, slug: string): MenuSnapshot {
  snapshot.restaurant.logo ??= SEEDS[slug]?.restaurant.logo;
  return snapshot;
}

/** Copia con las listas ordenadas por `order` (sort estable). */
function normalize(snapshot: MenuSnapshot): MenuSnapshot {
  const copy = structuredClone(snapshot);
  copy.categories.sort((a, b) => a.order - b.order);
  copy.dishes.sort((a, b) => a.order - b.order);
  return copy;
}

function upsert<T extends { id: string }>(list: T[], item: T): void {
  const index = list.findIndex((existing) => existing.id === item.id);
  if (index === -1) list.push(item);
  else list[index] = item;
}

/**
 * Seed + localStorage. Lectura: memoria → localStorage → seed.
 * Sin localStorage (servidor, modo privado) las escrituras viven en memoria.
 * Con la cuota llena no se guarda nada y se lanza `StorageFullError`.
 * En fase 1 el id del restaurante coincide con su slug.
 */
export class LocalMenuRepository implements MenuRepository {
  private readonly memory = new Map<string, MenuSnapshot>();

  constructor(private readonly storage: Storage | null = getBrowserStorage()) {}

  async getMenu(slug: string): Promise<MenuSnapshot | null> {
    const snapshot = this.read(slug);
    return snapshot ? normalize(snapshot) : null;
  }

  async saveRestaurant(restaurant: Restaurant): Promise<void> {
    const current = this.read(restaurant.slug);
    this.write(
      restaurant.slug,
      current
        ? { ...current, restaurant }
        : { restaurant, categories: [], dishes: [] },
    );
  }

  async saveCategory(category: Category): Promise<void> {
    const snapshot = this.require(category.restaurantId);
    upsert(snapshot.categories, category);
    this.write(category.restaurantId, snapshot);
  }

  async deleteCategory(restaurantId: string, id: string): Promise<void> {
    const snapshot = this.require(restaurantId);
    // Sin platos huérfanos ni borrados en cascada.
    if (snapshot.dishes.some((d) => d.categoryId === id)) throw new CategoryNotEmptyError();
    snapshot.categories = snapshot.categories.filter((c) => c.id !== id);
    this.write(restaurantId, snapshot);
  }

  async reorderCategories(restaurantId: string, orderedIds: string[]): Promise<void> {
    const snapshot = this.require(restaurantId);
    const positions = new Map(orderedIds.map((id, index) => [id, index]));
    // Mismo número, sin ids repetidos y todos presentes.
    const matches =
      orderedIds.length === snapshot.categories.length &&
      positions.size === orderedIds.length &&
      snapshot.categories.every((c) => positions.has(c.id));
    if (!matches) throw new Error(`Categories do not match: ${restaurantId}`);
    for (const category of snapshot.categories) category.order = positions.get(category.id)!;
    this.write(restaurantId, snapshot);
  }

  async saveDish(dish: Dish): Promise<void> {
    const snapshot = this.require(dish.restaurantId);
    upsert(snapshot.dishes, dish);
    this.write(dish.restaurantId, snapshot);
  }

  async deleteDish(restaurantId: string, id: string): Promise<void> {
    const snapshot = this.require(restaurantId);
    snapshot.dishes = snapshot.dishes.filter((d) => d.id !== id);
    this.write(restaurantId, snapshot);
  }

  private require(slug: string): MenuSnapshot {
    const snapshot = this.read(slug);
    if (!snapshot) throw new Error(`Restaurant not found: ${slug}`);
    return snapshot;
  }

  /** Devuelve una copia que se puede mutar sin afectar a la memoria ni al seed. */
  private read(slug: string): MenuSnapshot | null {
    const inMemory = this.memory.get(slug);
    if (inMemory) return structuredClone(inMemory);

    const stored = this.readStorage(slug);
    if (stored) return stored;

    const seed = SEEDS[slug];
    return seed ? structuredClone(seed) : null;
  }

  private readStorage(slug: string): MenuSnapshot | null {
    if (!this.storage) return null;
    try {
      const raw = this.storage.getItem(menuStorageKey(slug));
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<StoredMenu> | null;
      if (parsed?.version !== STORAGE_VERSION) return null;
      return isSnapshot(parsed.snapshot, slug) ? withSeedLogo(parsed.snapshot, slug) : null;
    } catch {
      // JSON roto o storage inaccesible: se ignora y se usa el seed.
      return null;
    }
  }

  private write(slug: string, snapshot: MenuSnapshot): void {
    if (this.storage) {
      try {
        const payload: StoredMenu = { version: STORAGE_VERSION, snapshot };
        this.storage.setItem(menuStorageKey(slug), JSON.stringify(payload));
        this.memory.delete(slug);
        return;
      } catch (error) {
        if (isQuotaExceeded(error)) throw new StorageFullError({ cause: error });
        // Storage bloqueado u otro fallo: cae a memoria.
      }
    }
    this.memory.set(slug, structuredClone(snapshot));
  }
}
