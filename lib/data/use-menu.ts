"use client";

import { useEffect, useState } from "react";
import { getMenuRepository } from "./index";
import type { MenuSnapshot } from "./types";

/**
 * Parte del snapshot que pinta el servidor (seed) y, tras montar, lo sustituye por el
 * de localStorage si existe. El primer render cliente coincide con el del servidor,
 * así que no hay diferencias de hidratación.
 * `ready` pasa a `true` cuando ya se ha consultado el repositorio: hasta entonces
 * `menu` puede no ser la carta definitiva.
 */
export function useMenu(initial: MenuSnapshot): { menu: MenuSnapshot; ready: boolean } {
  const slug = initial.restaurant.slug;
  const [loaded, setLoaded] = useState<{ slug: string; menu: MenuSnapshot | null } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const settle = (menu: MenuSnapshot | null) => {
      if (!cancelled) setLoaded({ slug, menu });
    };
    getMenuRepository()
      .getMenu(slug)
      // Si falla, se mantiene el snapshot del servidor.
      .then(settle, () => settle(null));
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const ready = loaded?.slug === slug;
  return { menu: (ready && loaded?.menu) || initial, ready };
}
