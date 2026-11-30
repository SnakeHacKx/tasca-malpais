"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";

/** `id` es el de la sección en el DOM. */
export type CategoryTab = { id: string; label: string };

/** Interacciones que indican que quien lee vuelve a desplazarse por su cuenta. */
const USER_INPUT_EVENTS = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

const scrollBehavior = (): ScrollBehavior =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

/**
 * Barra fija de la carta (Figma 8:5521): `action`, que no se desplaza, y las pestañas de
 * categoría (maestro 15:3916). La pestaña activa sigue al scroll y al pulsarla se
 * desplaza hasta su sección. Su alto es `--menu-bar-height`.
 */
export function CategoryTabs({ items, action }: { items: CategoryTab[]; action: ReactNode }) {
  const t = useTranslations("menu");
  const barRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  // Tras pulsar una pestaña, el scroll-spy no la cambia: las últimas secciones pueden
  // no llegar hasta arriba y quedaría activa otra.
  const pinnedRef = useRef(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [stuck, setStuck] = useState(false);

  const active = items.some(({ id }) => id === selected) ? selected : items[0]?.id;

  useEffect(() => {
    const sections = items
      .map(({ id }) => document.getElementById(id))
      .filter((section) => section !== null);

    const visible = new Set<string>();

    const update = () => {
      setStuck((barRef.current?.getBoundingClientRect().top ?? 1) <= 0);
      if (pinnedRef.current) return;
      // Arriba del todo manda la primera sección y, al final de la página, la última,
      // aunque no lleguen a la zona observada.
      const atStart = window.scrollY === 0;
      const atEnd =
        window.scrollY > 0 &&
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      const next = atStart
        ? sections[0]
        : atEnd
          ? sections.at(-1)
          : sections.find(({ id }) => visible.has(id));
      if (next) setSelected(next.id);
    };

    // Zona observada: desde donde queda una sección al pulsar su pestaña (su
    // `scroll-margin-top`) hasta el 40 % de la ventana. Activa la primera que la toca.
    const offset = sections[0]
      ? parseFloat(getComputedStyle(sections[0]).scrollMarginTop) || 0
      : 0;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        update();
      },
      { rootMargin: `-${offset}px 0px -60% 0px` },
    );
    sections.forEach((section) => observer.observe(section));

    const unpin = () => {
      pinnedRef.current = false;
    };
    window.addEventListener("scroll", update, { passive: true });
    USER_INPUT_EVENTS.forEach((name) => window.addEventListener(name, unpin, { passive: true }));

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
      USER_INPUT_EVENTS.forEach((name) => window.removeEventListener(name, unpin));
    };
  }, [items]);

  // Centra la pestaña activa moviendo solo la barra, sin tocar el scroll de la página.
  useEffect(() => {
    const list = listRef.current;
    const tab = list?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!list || !tab) return;
    list.scrollTo({
      left: tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2,
      behavior: scrollBehavior(),
    });
  }, [active]);

  const select = (id: string) => {
    pinnedRef.current = true;
    setSelected(id);
    document.getElementById(id)?.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
  };

  return (
    <div
      ref={barRef}
      className={`sticky top-0 z-10 flex h-(--menu-bar-height) items-center bg-bg ${
        stuck ? "shadow-bar" : ""
      }`}
    >
      <div className="shrink-0 pl-4">{action}</div>
      {items.length > 0 && (
        <>
          <span aria-hidden="true" className="ml-2 h-8 w-px shrink-0 bg-border" />
          <nav aria-label={t("categories")} className="ml-2 h-full min-w-0 flex-1">
            <ul
              ref={listRef}
              className="relative flex h-full items-center gap-2 overflow-x-auto pr-4 [scrollbar-width:none]"
            >
              {items.map(({ id, label }) => {
                const isActive = id === active;
                return (
                  <li key={id} className="shrink-0">
                    <button
                      type="button"
                      aria-current={isActive ? "true" : undefined}
                      onClick={() => select(id)}
                      className={`flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-small whitespace-nowrap ${
                        isActive
                          ? "border-primary bg-primary text-surface"
                          : "border-border bg-surface text-text"
                      }`}
                    >
                      {label}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        </>
      )}
    </div>
  );
}
