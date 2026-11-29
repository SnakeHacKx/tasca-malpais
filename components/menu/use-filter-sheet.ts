"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Abre y cierra la hoja del filtro con una entrada de historial propia, sin parámetro en
 * la URL: así el botón Atrás la cierra sin salir de la carta.
 */
export function useFilterSheet() {
  const [isOpen, setIsOpen] = useState(false);
  // `history.back()` es asíncrono: sin esta marca, dos cierres seguidos saldrían de la carta.
  const goingBackRef = useRef(false);
  const afterCloseRef = useRef<(() => void) | undefined>(undefined);

  useEffect(() => {
    // Cualquier salto en el historial cierra la hoja; solo se abre con su botón.
    const onPopState = () => {
      goingBackRef.current = false;
      setIsOpen(false);
      const afterClose = afterCloseRef.current;
      afterCloseRef.current = undefined;
      // En otra tarea: el navegador restaura el scroll de la entrada tras este evento.
      if (afterClose) setTimeout(afterClose);
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  return {
    isOpen,
    open() {
      // Sin el `history.state` actual: con las marcas internas de Next, el router daría la
      // llamada por suya.
      window.history.pushState({ filterSheet: true }, "", window.location.href);
      setIsOpen(true);
    },
    /** `afterClose` se ejecuta con la hoja ya cerrada y el scroll de la carta restaurado. */
    close(afterClose?: () => void) {
      if (goingBackRef.current) return;
      if (window.history.state?.filterSheet) {
        // La entrada la creó la hoja: se cierra al llegar el `popstate`.
        goingBackRef.current = true;
        afterCloseRef.current = afterClose;
        window.history.back();
      } else {
        setIsOpen(false);
        if (afterClose) setTimeout(afterClose);
      }
    },
  };
}
