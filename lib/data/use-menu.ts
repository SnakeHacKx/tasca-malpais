"use client";

import { useEffect, useState } from "react";
import { getMenuRepository } from "./index";
import type { MenuSnapshot } from "./types";

/**
 * Parte del snapshot que pinta el servidor (seed) y, tras montar, lo sustituye por el
 * de localStorage si existe. El primer render cliente coincide con el del servidor,
 * así que no hay diferencias de hidratación.
 */
export function useMenu(initial: MenuSnapshot): MenuSnapshot {
  const slug = initial.restaurant.slug;
  const [stored, setStored] = useState<{ slug: string; menu: MenuSnapshot } | null>(null);

  useEffect(() => {
    let cancelled = false;
    getMenuRepository()
      .getMenu(slug)
      .then((menu) => {
        if (!cancelled && menu) setStored({ slug, menu });
      })
      .catch(() => {
        // Se mantiene el snapshot del servidor.
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  return stored?.slug === slug ? stored.menu : initial;
}
