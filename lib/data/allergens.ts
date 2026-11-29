import type { AllergenId } from "./types";

export interface Allergen {
  id: AllergenId;
  /** Ruta pública del icono SVG (exportado de Figma 15:4058). */
  icon: string;
}

const allergen = (id: AllergenId): Allergen => ({
  id,
  icon: `/icons/allergens/${id}.svg`,
});

/** Los 14 alérgenos de la UE, en el orden del filtro de la carta (Figma P4 8:5812). */
export const ALLERGENS: readonly Allergen[] = [
  allergen("gluten"),
  allergen("crustaceans"),
  allergen("eggs"),
  allergen("fish"),
  allergen("peanuts"),
  allergen("soy"),
  allergen("milk"),
  allergen("tree-nuts"),
  allergen("celery"),
  allergen("mustard"),
  allergen("sesame"),
  allergen("sulphites"),
  allergen("lupin"),
  allergen("molluscs"),
];

export const ALLERGEN_ICONS: ReadonlyMap<AllergenId, string> = new Map(
  ALLERGENS.map(({ id, icon }) => [id, icon]),
);
