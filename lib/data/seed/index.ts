import type { MenuSnapshot } from "../types";
import tascaMalpais from "./tasca-malpais.json";

/** Seed por slug de restaurante. Para añadir un restaurante, importar su JSON y registrarlo aquí. */
export const SEEDS: Readonly<Record<string, MenuSnapshot>> = {
  "tasca-malpais": tascaMalpais as MenuSnapshot,
};
