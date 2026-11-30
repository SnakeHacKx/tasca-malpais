"use client";

import { useEffect, useRef, useState } from "react";
import { allergenFilterKey, parseExcluded } from "@/lib/allergen-filter";
import { ALLERGENS, type AllergenId } from "@/lib/data";

type FilterState = {
  excluded: AllergenId[];
  /** Sobrevive al cierre de la hoja: un cierre por error no pierde lo marcado. */
  draft: AllergenId[];
};

// Los dos arrays van en el orden de `ALLERGENS`: basta con compararlos como texto.
const isSame = (a: AllergenId[], b: AllergenId[]) => a.join() === b.join();

/** El filtro guardado, o `undefined` si no se puede usar `sessionStorage`. */
function readStored(slug: string): AllergenId[] | undefined {
  try {
    return parseExcluded(window.sessionStorage.getItem(allergenFilterKey(slug)));
  } catch {
    return undefined;
  }
}

function writeStored(slug: string, excluded: AllergenId[]) {
  try {
    window.sessionStorage.setItem(allergenFilterKey(slug), JSON.stringify(excluded));
  } catch {
    // Storage bloqueado o lleno: el filtro vive solo en memoria.
  }
}

/**
 * Filtro activo (guardado en `sessionStorage`) y borrador de la hoja (en memoria); los dos,
 * en el orden de `ALLERGENS`.
 */
export function useAllergenFilter(slug: string) {
  const [{ excluded, draft }, setState] = useState<FilterState>({ excluded: [], draft: [] });
  const scrollTopRef = useRef(false);

  // Se lee tras montar, no en el render: el HTML prerenderizado no conoce el filtro.
  // También al volver a una carta que Next conservaba oculta, por si cambió en otro idioma.
  useEffect(() => {
    const timer = setTimeout(() => {
      const stored = readStored(slug);
      if (stored === undefined) return;
      setState((current) =>
        isSame(current.excluded, stored) ? current : { excluded: stored, draft: stored },
      );
    });
    return () => clearTimeout(timer);
  }, [slug]);

  // Al cambiar el filtro cambian la cabecera y la carta: se vuelve arriba. En un efecto,
  // para que ocurra después de que la hoja desbloquee el scroll y restaure su posición.
  useEffect(() => {
    if (!scrollTopRef.current) return;
    scrollTopRef.current = false;
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [excluded]);

  /** Cambia el filtro activo, lo guarda y pide volver arriba. */
  const commit = (next: AllergenId[]) => {
    scrollTopRef.current = true;
    writeStored(slug, next);
    setState({ excluded: next, draft: next });
  };

  const setDraft = (next: (current: AllergenId[]) => AllergenId[]) =>
    setState((current) => ({ ...current, draft: next(current.draft) }));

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
      setDraft(() => []);
    },
    apply() {
      if (!isSame(draft, excluded)) commit(draft);
    },
    remove() {
      commit([]);
    },
  };
}
