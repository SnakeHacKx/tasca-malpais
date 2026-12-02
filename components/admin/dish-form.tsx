"use client";

import { useEffect, useLayoutEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import type { MenuSnapshot } from "@/lib/data";
import { useMenu } from "@/lib/data/use-menu";
import { usePanelNotice } from "./panel-guard";

/** Pantalla de crear o editar un plato (Figma A3 11:6170). Sin `dishId` es un plato nuevo. */
export function DishForm({ initial, dishId }: { initial: MenuSnapshot; dishId?: string }) {
  const { menu, ready } = useMenu(initial);
  const router = useRouter();
  const { dismissNotice } = usePanelNotice();
  const t = useTranslations("admin.form");
  const listPath = `/${menu.restaurant.slug}/admin/platos`;
  const missing =
    ready && dishId !== undefined && !menu.dishes.some((dish) => dish.id === dishId);

  // Los avisos anteriores no pertenecen a este formulario.
  useLayoutEffect(() => dismissNotice(), [dismissNotice]);

  useEffect(() => {
    if (missing) router.replace(listPath);
  }, [missing, router, listPath]);

  if (missing) return null;

  return (
    <main>
      {/* Cabecera del formulario (Figma 11:6171). */}
      <header className="flex h-22 items-center gap-2 px-4 pt-4">
        {/* `replace`: Atrás no vuelve al formulario. El margen deja el título donde está en Figma. */}
        <Link
          href={listPath}
          replace
          aria-label={t("back")}
          className="-mr-1 flex size-11 shrink-0 items-center text-text"
        >
          <ArrowLeft aria-hidden="true" size={22} strokeWidth={1.6} absoluteStrokeWidth />
        </Link>
        <h1 className="min-w-0 flex-1 font-display text-h1 text-text">
          {t(dishId === undefined ? "newTitle" : "editTitle")}
        </h1>
      </header>
    </main>
  );
}
