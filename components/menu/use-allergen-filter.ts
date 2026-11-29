"use client";

import { useState } from "react";
import { ALLERGENS, type AllergenId } from "@/lib/data";

/** Filtro activo y borrador de la hoja; los dos, en el orden de `ALLERGENS`. */
export function useAllergenFilter() {
  const [excluded, setExcluded] = useState<AllergenId[]>([]);
  // Sobrevive al cierre de la hoja: un cierre por error no pierde lo marcado.
  const [draft, setDraft] = useState<AllergenId[]>([]);

  return {
    excluded,
    draft,
    toggleDraft(id: AllergenId) {
      setDraft((current) =>
        ALLERGENS.map((allergen) => allergen.id).filter(
          (other) => current.includes(other) !== (other === id),
        ),
      );
    },
    clearDraft() {
      setDraft([]);
    },
    apply() {
      setExcluded(draft);
    },
    remove() {
      setExcluded([]);
      setDraft([]);
    },
  };
}
