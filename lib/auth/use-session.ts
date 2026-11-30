"use client";

import { useLayoutEffect, useState } from "react";
import type { Session } from "./auth-repository";
import { getAuthRepository } from "./index";

export type SessionState =
  | { status: "loading" }
  | { status: "anonymous" }
  | { status: "authenticated"; session: Session };

/**
 * Sesión del panel, leída tras montar: el primer render cliente coincide con el del
 * servidor y es siempre `loading`.
 * Next conserva ocultas las páginas ya visitadas. Al ocultarse se olvida lo leído, para
 * que al volver no se pinte una sesión que quizá ya se cerró, y se lee de nuevo.
 */
export function useSession(restaurantId: string): SessionState {
  const [loaded, setLoaded] = useState<{ restaurantId: string; session: Session | null } | null>(
    null,
  );

  // De layout: su limpieza corre antes de que la página oculta pueda volver a pintarse.
  useLayoutEffect(() => {
    let cancelled = false;
    const settle = (session: Session | null) => {
      if (!cancelled) setLoaded({ restaurantId, session });
    };
    getAuthRepository()
      .getSession(restaurantId)
      .then(settle, () => settle(null));
    return () => {
      cancelled = true;
      setLoaded(null);
    };
  }, [restaurantId]);

  if (loaded?.restaurantId !== restaurantId) return { status: "loading" };
  return loaded.session
    ? { status: "authenticated", session: loaded.session }
    : { status: "anonymous" };
}
