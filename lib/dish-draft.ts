import {
  ALLERGENS,
  type AllergenId,
  type Category,
  type Dish,
  type Locale,
  type MenuSnapshot,
} from "./data";

/** Contenido del formulario de un plato. */
export interface DishDraft {
  nameEs: string;
  nameEn: string;
  descriptionEs: string;
  descriptionEn: string;
  /** Tal como se escribe: "9,50" o "9.50". */
  price: string;
  /** "" = sin elegir. */
  categoryId: string;
  allergens: AllergenId[];
  recommended: boolean;
  image: string;
}

/** Campos que pueden tener errores. */
export type DishDraftField = "nameEs" | "price" | "categoryId";

export function emptyDraft(): DishDraft {
  return {
    nameEs: "",
    nameEn: "",
    descriptionEs: "",
    descriptionEn: "",
    price: "",
    categoryId: "",
    allergens: [],
    recommended: false,
    image: "",
  };
}

export function draftFromDish(dish: Dish, locale: Locale): DishDraft {
  const price = (dish.priceCents / 100).toFixed(2);
  return {
    nameEs: dish.name.es,
    nameEn: dish.name.en,
    descriptionEs: dish.description.es,
    descriptionEn: dish.description.en,
    price: locale === "es" ? price.replace(".", ",") : price,
    categoryId: dish.categoryId,
    allergens: [...dish.allergens],
    recommended: dish.recommended,
    image: dish.image,
  };
}

/** `true` si guardar `a` o `b` daría el mismo plato. */
export function isSameDraft(a: DishDraft, b: DishDraft): boolean {
  return JSON.stringify(comparable(a)) === JSON.stringify(comparable(b));
}

/** Sin lo que se pierde al guardar: espacios, forma de escribir el precio y orden de marcado. */
function comparable(draft: DishDraft) {
  return [
    draft.nameEs.trim(),
    draft.nameEn.trim(),
    draft.descriptionEs.trim(),
    draft.descriptionEn.trim(),
    parsePrice(draft.price) ?? draft.price.trim(),
    draft.categoryId,
    [...draft.allergens].sort(),
    draft.recommended,
    draft.image,
  ];
}

/** Céntimos, o `null` si no es un precio mayor que 0 con 2 decimales como máximo. */
export function parsePrice(text: string): number | null {
  const match = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(text.trim());
  if (!match) return null;
  // Con enteros: así no hay errores de coma flotante.
  const cents = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}

/** Campos que faltan o no valen, en el orden del formulario. */
export function validateDraft(draft: DishDraft, categories: Category[]): DishDraftField[] {
  const invalid: DishDraftField[] = [];
  if (!draft.nameEs.trim()) invalid.push("nameEs");
  if (parsePrice(draft.price) === null) invalid.push("price");
  if (!categories.some((category) => category.id === draft.categoryId)) invalid.push("categoryId");
  return invalid;
}

/** Plato listo para guardar a partir de un borrador válido. `previous` falta en un plato nuevo. */
export function draftToDish(draft: DishDraft, menu: MenuSnapshot, previous?: Dish): Dish {
  const priceCents = parsePrice(draft.price);
  if (priceCents === null) throw new Error("Invalid dish draft");

  return {
    id: previous?.id ?? newDishId(),
    restaurantId: menu.restaurant.id,
    categoryId: draft.categoryId,
    name: { es: draft.nameEs.trim(), en: draft.nameEn.trim() },
    description: { es: draft.descriptionEs.trim(), en: draft.descriptionEn.trim() },
    priceCents,
    image: draft.image,
    allergens: orderAllergens(draft.allergens, previous?.allergens ?? []),
    recommended: draft.recommended,
    available: previous?.available ?? true,
    order:
      previous?.categoryId === draft.categoryId
        ? previous.order
        : lastOrder(menu.dishes, draft.categoryId) + 1,
  };
}

/** Sin `crypto.randomUUID`, que no existe al probar por `http` desde el móvil. */
function newDishId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  return `dish-${Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

/** Los que ya estaban conservan su orden; los nuevos van al final, en el del catálogo. */
function orderAllergens(selected: AllergenId[], previous: AllergenId[]): AllergenId[] {
  const kept = previous.filter((id) => selected.includes(id));
  const added = ALLERGENS.map(({ id }) => id).filter(
    (id) => selected.includes(id) && !kept.includes(id),
  );
  return [...kept, ...added];
}

/** Mayor `order` de la categoría, o -1 si está vacía. */
function lastOrder(dishes: Dish[], categoryId: string): number {
  return Math.max(-1, ...dishes.filter((d) => d.categoryId === categoryId).map((d) => d.order));
}
