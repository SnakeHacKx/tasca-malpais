"use client";

import { useEffect } from "react";

/**
 * Mantiene `title` en la pestaña mientras la pantalla está a la vista. El servidor solo
 * conoce el nombre del seed, y Next vuelve a escribir su título al navegar.
 */
export function useDocumentTitle(title: string) {
  useEffect(() => {
    const apply = () => {
      if (document.title !== title) document.title = title;
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [title]);
}
