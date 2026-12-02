import type { Category, MenuSnapshot } from "./data";
import { randomId } from "./random-id";

/** Contenido de la hoja de una categoría. */
export interface CategoryDraft {
  nameEs: string;
  nameEn: string;
}

/** Errores del nombre en español, el único campo que puede tenerlos. */
export type CategoryNameError = "required" | "duplicate";

export function emptyCategoryDraft(): CategoryDraft {
  return { nameEs: "", nameEn: "" };
}

export function draftFromCategory(category: Category): CategoryDraft {
  return { nameEs: category.name.es, nameEn: category.name.en };
}

/** Sin espacios en los extremos, en minúsculas y sin acentos. La "ñ" es otra letra y se conserva. */
export function normalizeCategoryName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/(?!(?<=n)̃)\p{Mn}/gu, "")
    .normalize("NFC");
}

/** `null` si vale. `editingId` se excluye al buscar duplicados. */
export function validateCategoryDraft(
  draft: CategoryDraft,
  categories: Category[],
  editingId?: string,
): CategoryNameError | null {
  const name = normalizeCategoryName(draft.nameEs);
  if (!name) return "required";
  const taken = categories.some(
    (category) => category.id !== editingId && normalizeCategoryName(category.name.es) === name,
  );
  return taken ? "duplicate" : null;
}

/** Categoría lista para guardar a partir de un borrador válido. `previous` falta en una nueva. */
export function draftToCategory(
  draft: CategoryDraft,
  menu: MenuSnapshot,
  previous?: Category,
): Category {
  if (validateCategoryDraft(draft, menu.categories, previous?.id)) {
    throw new Error("Invalid category draft");
  }
  const name = { es: draft.nameEs.trim(), en: draft.nameEn.trim() };
  // Al renombrar se conserva todo lo demás, `itemLabel` incluido.
  if (previous) return { ...previous, name };
  return {
    id: randomId("category"),
    restaurantId: menu.restaurant.id,
    name,
    // Al final de la carta; 0 si es la primera.
    order: Math.max(-1, ...menu.categories.map((category) => category.order)) + 1,
  };
}

/** Ids con `id` intercambiado con su vecino; sin cambios en los extremos. */
export function moveCategory(orderedIds: string[], id: string, direction: "up" | "down"): string[] {
  const ids = [...orderedIds];
  const from = ids.indexOf(id);
  const to = from + (direction === "up" ? -1 : 1);
  if (from === -1 || to < 0 || to >= ids.length) return ids;
  [ids[from], ids[to]] = [ids[to], ids[from]];
  return ids;
}
