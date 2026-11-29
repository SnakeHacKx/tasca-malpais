"use client";

import { useEffect, useRef, useState } from "react";
import { ALLERGENS, type AllergenId } from "@/lib/data";

/** Filtro activo y borrador de la hoja; los dos, en el orden de `ALLERGENS`. */
export function useAllergenFilter() {
  const [excluded, setExcluded] = useState<AllergenId[]>([]);
  // Sobrevive al cierre de la hoja: un cierre por error no pierde lo marcado.
  const [draft, setDraft] = useState<AllergenId[]>([]);
  const scrollTopRef = useRef(false);

  // Al cambiar el filtro cambian la cabecera y la carta: se vuelve arriba. En un efecto,
  // para que ocurra después de que la hoja desbloquee el scroll y restaure su posición.
  useEffect(() => {
    if (!scrollTopRef.current) return;
    scrollTopRef.current = false;
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [excluded]);

  /** Cambia el filtro activo y pide volver arriba. */
  const commit = (next: AllergenId[]) => {
    scrollTopRef.current = true;
    setExcluded(next);
  };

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
      // Los dos van en el mismo orden: basta con compararlos como texto.
      if (draft.join() !== excluded.join()) commit(draft);
    },
    remove() {
      commit([]);
      setDraft([]);
    },
  };
}
