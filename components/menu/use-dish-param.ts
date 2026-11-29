"use client";

import { useEffect, useRef, useState } from "react";

const PARAM = "plato";

const readParam = () => new URLSearchParams(window.location.search).get(PARAM);

/** La URL actual con `?plato=<id>`, o sin el parámetro si `id` es `null`. */
function urlWithDish(id: string | null) {
  const url = new URL(window.location.href);
  if (id === null) url.searchParams.delete(PARAM);
  else url.searchParams.set(PARAM, id);
  return `${url.pathname}${url.search}${url.hash}`;
}

/*
 * A `pushState` y `replaceState` no se les pasa el `history.state` actual: con las marcas
 * internas de Next, el router daría la llamada por suya y no actualizaría su URL.
 */

/** Sincroniza el plato abierto con `?plato=<id>` usando window.history (sin useSearchParams). */
export function useDishParam(
  dishIds: readonly string[],
  /** `false` mientras `dishIds` puede no ser la lista definitiva: aún no se descarta ningún id. */
  ready: boolean,
) {
  // Se lee tras montar, no en el render: el HTML prerenderizado no conoce la URL.
  const [param, setParam] = useState<string | null>(null);
  // `history.back()` es asíncrono: sin esta marca, dos cierres seguidos saldrían de la carta.
  const goingBackRef = useRef(false);

  useEffect(() => {
    const sync = () => {
      goingBackRef.current = false;
      setParam(readParam());
    };

    // La primera lectura se difiere: así, cuando haya que limpiar la URL, el router de Next
    // ya habrá adaptado `history` (lo hace en un efecto posterior a este).
    const timer = setTimeout(sync);
    window.addEventListener("popstate", sync);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("popstate", sync);
    };
  }, []);

  const known = param !== null && dishIds.includes(param);
  const unknown = ready && param !== null && !known;

  // Un id que no está en la carta se quita de la URL.
  useEffect(() => {
    if (unknown) window.history.replaceState(null, "", urlWithDish(null));
  }, [unknown, param]);

  return {
    dishId: known ? param : null,
    open(id: string) {
      window.history.pushState({ dishSheet: true }, "", urlWithDish(id));
      setParam(id);
    },
    close() {
      if (goingBackRef.current) return;
      if (window.history.state?.dishSheet) {
        // La entrada la creó la hoja: se cierra al llegar el `popstate`.
        goingBackRef.current = true;
        window.history.back();
      } else {
        // Se llegó con un enlace: volver atrás sacaría de la carta.
        window.history.replaceState(null, "", urlWithDish(null));
        setParam(null);
      }
    },
  };
}
