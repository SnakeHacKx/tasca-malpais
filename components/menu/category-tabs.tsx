"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

/** `id` es el de la sección en el DOM. */
export type CategoryTab = { id: string; label: string };

/** Interacciones que indican que quien lee vuelve a desplazarse por su cuenta. */
const USER_INPUT_EVENTS = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

const scrollBehavior = (): ScrollBehavior =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

/**
 * Barra fija de pestañas de categoría (Figma 8:5521, maestro 15:3916).
 * La pestaña activa sigue al scroll y al pulsarla se desplaza hasta su sección.
 * Su alto es `--menu-bar-height`.
 */
export function CategoryTabs({ items }: { items: CategoryTab[] }) {
  const t = useTranslations("menu");
  const barRef = useRef<HTMLElement>(null);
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
    if (sections.length === 0) return;

    const visible = new Set<string>();

    const update = () => {
      setStuck((barRef.current?.getBoundingClientRect().top ?? 1) <= 0);
      if (pinnedRef.current) return;
      // Al final de la página manda la última sección, aunque no llegue bajo la barra.
      const atEnd =
        window.scrollY > 0 &&
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      const next = atEnd ? sections.at(-1) : sections.find(({ id }) => visible.has(id));
      if (next) setSelected(next.id);
    };

    // Zona observada: desde donde queda una sección al pulsar su pestaña (su
    // `scroll-margin-top`) hasta el 40 % de la ventana. Activa la primera que la toca.
    const offset = parseFloat(getComputedStyle(sections[0]).scrollMarginTop) || 0;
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
    <nav
      ref={barRef}
      aria-label={t("categories")}
      className={`sticky top-0 z-10 h-(--menu-bar-height) bg-bg ${stuck ? "shadow-bar" : ""}`}
    >
      <ul
        ref={listRef}
        className="relative flex h-full items-center gap-2 overflow-x-auto px-4 [scrollbar-width:none]"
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
  );
}
