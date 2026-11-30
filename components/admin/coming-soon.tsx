"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";

/** Pantalla del panel todavía sin contenido: título, aviso y, si hace falta, acciones. */
export function ComingSoon({
  title,
  children,
}: {
  /** Clave del título dentro de `admin`. */
  title: "nav.dishes" | "nav.categories" | "nav.restaurant" | "soon.qrTitle";
  children?: ReactNode;
}) {
  const t = useTranslations("admin");

  return (
    <main>
      {/* Cabecera de pantalla del panel (Figma 11:6009). */}
      <header className="flex h-22 items-center px-4 pt-4">
        <h1 className="font-display text-h1 text-text">{t(title)}</h1>
      </header>
      <div className="flex flex-col gap-8 px-4 pt-2 pb-6">
        <p className="py-12 text-center text-body text-text-secondary">{t("soon.message")}</p>
        {children}
      </div>
    </main>
  );
}
