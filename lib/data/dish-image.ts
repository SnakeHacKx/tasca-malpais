import type { Dish } from "./types";

export const DISH_PLACEHOLDER = "/icons/ui/dish-placeholder.svg";

/** Foto del plato, o la imagen genérica si no tiene. */
export function dishImageSrc(dish: Pick<Dish, "image">): string {
  return dish.image || DISH_PLACEHOLDER;
}
