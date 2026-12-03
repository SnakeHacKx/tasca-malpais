export type Locale = "es" | "en";
export type LocalizedText = { es: string; en: string };
export type PluralText = { one: string; other: string };

export type AllergenId =
  | "gluten"
  | "crustaceans"
  | "eggs"
  | "fish"
  | "peanuts"
  | "soy"
  | "milk"
  | "tree-nuts"
  | "celery"
  | "mustard"
  | "sesame"
  | "sulphites"
  | "lupin"
  | "molluscs";

export type DayOfWeek = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

/** Franja horaria en formato "HH:mm", 24 h. */
export type TimeRange = { open: string; close: string };

export interface Restaurant {
  /** Igual al slug en fase 1, p. ej. "tasca-malpais". */
  id: string;
  slug: string;
  name: string;
  /** Eyebrow de la cabecera, p. ej. "Tasca". */
  type: LocalizedText;
  /** Iniciales del sello, p. ej. "TM". */
  monogram: string;
  /** Ruta o data URL PNG. Si falta, se ve el sello con las iniciales. */
  logo?: string;
  coverImage: string;
  address: string;
  /** Zona horaria IANA, p. ej. "Atlantic/Canary". */
  timezone: string;
  /** Lista vacía = cerrado ese día. */
  openingHours: Record<DayOfWeek, TimeRange[]>;
  taxNote: LocalizedText;
  /** Enlace wa.me. */
  whatsapp: string;
  /** Enlace de reseña de Google. */
  reviewUrl: string;
}

export interface Category {
  id: string;
  restaurantId: string;
  name: LocalizedText;
  /** 0-based; define el orden de las pestañas. */
  order: number;
  /** Sustantivo del contador. Si falta, la UI usa `menu.items` ("plato/platos"). */
  itemLabel?: { es: PluralText; en: PluralText };
}

export interface Dish {
  id: string;
  restaurantId: string;
  categoryId: string;
  name: LocalizedText;
  description: LocalizedText;
  /** Céntimos enteros: 650 = 6,50 €. */
  priceCents: number;
  image: string;
  /** Ids estables, en el orden de presentación del plato (el de Figma P3), no necesariamente el del catálogo. */
  allergens: AllergenId[];
  /** Etiqueta "Recomendado". */
  recommended: boolean;
  /** false = etiqueta "Agotado" y plato atenuado. */
  available: boolean;
  /** Orden dentro de su categoría. */
  order: number;
}

export interface MenuSnapshot {
  restaurant: Restaurant;
  categories: Category[];
  dishes: Dish[];
}
