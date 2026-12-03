"use client";

import { useId, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { Plus } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  getMenuRepository,
  localizedText,
  StorageFullError,
  type Category,
  type Locale,
  type MenuSnapshot,
} from "@/lib/data";
import { useMenu } from "@/lib/data/use-menu";
import { moveCategory } from "@/lib/category-draft";
import { CategoryRow } from "./category-row";
import { CategorySheet } from "./category-sheet";
import { PanelNotice, usePanelNotice, type NoticeKey } from "./panel-guard";
import { useDragReorder } from "./use-drag-reorder";

/** Categorías de la carta en el panel (Figma A6 11:6579). */
export function CategoryList({ initial }: { initial: MenuSnapshot }) {
  const { menu, ready, reload } = useMenu(initial);
  const { showNotice, dismissNotice } = usePanelNotice();
  const sheet = useCategorySheet(dismissNotice);
  const { categories, move } = useCategoryOrder(menu, reload, showNotice);
  const ids = categories.map((category) => category.id);
  const { listRef, draggingId, handleProps, itemStyle } = useDragReorder(ids, move);
  const follow = useHandleFocus(listRef, ids);
  /** Texto que anuncia el lector de pantalla tras mover con el teclado. */
  const [announcement, setAnnouncement] = useState("");
  // El layout solo deja pasar los idiomas de `routing.locales`.
  const locale = useLocale() as Locale;
  const t = useTranslations("admin");
  // Prefijo único: Next conserva oculta la lista del otro idioma al cambiar de ruta.
  const helpId = useId();

  function step(category: Category, index: number, delta: -1 | 1) {
    const to = index + delta;
    if (to < 0 || to >= categories.length) return;
    follow(category.id);
    setAnnouncement(
      t("categories.moved", {
        name: localizedText(category.name, locale),
        position: to + 1,
        total: categories.length,
      }),
    );
    void move(category.id, to);
  }

  async function handleSaved() {
    // Ya está guardada: si no se puede releer, se verá al volver a la pantalla.
    await reload().catch(() => {});
    sheet.close();
    showNotice("saved");
  }

  async function handleDeleted() {
    await reload().catch(() => {});
    sheet.close();
    showNotice("categoryDeleted");
  }

  return (
    <main>
      {/* Cabecera de pantalla del panel (Figma 11:6580). */}
      <header className="flex h-22 items-center px-4 pt-4">
        <h1 className="font-display text-h1 text-text">{t("nav.categories")}</h1>
      </header>
      {/* El margen inferior deja el botón por encima del aviso flotante. */}
      <div className="flex flex-col gap-5 px-4 pt-2 pb-18">
        <p className="text-body text-text-secondary">{t("categories.intro")}</p>
        {/* Hasta leer el repositorio no se pinta: se guardaría sobre los datos del seed. */}
        {ready && (
          <>
            {categories.length > 0 ? (
              <ul ref={listRef} className="relative flex flex-col gap-3">
                {categories.map((category, index) => {
                  const dragging = category.id === draggingId;
                  return (
                    <li
                      key={category.id}
                      data-category={category.id}
                      style={itemStyle(index)}
                      className={
                        dragging
                          ? "relative z-10"
                          : draggingId
                            ? "transition-transform duration-150 motion-reduce:transition-none"
                            : undefined
                      }
                    >
                      <CategoryRow
                        category={category}
                        locale={locale}
                        dragging={dragging}
                        handleProps={handleProps(category.id)}
                        helpId={helpId}
                        onStep={(delta) => step(category, index, delta)}
                        onEdit={() => sheet.open(category)}
                      />
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="py-12 text-center text-body text-text-secondary">
                {t("categories.empty")}
              </p>
            )}
            <Button
              large
              aria-haspopup="dialog"
              onClick={() => sheet.open()}
              className="scroll-mb-36"
            >
              <Plus aria-hidden="true" size={20} strokeWidth={1.6} absoluteStrokeWidth />
              {t("categories.new")}
            </Button>
          </>
        )}
        <p id={helpId} hidden>
          {t("categories.moveHelp")}
        </p>
        <p role="status" className="sr-only">
          {announcement}
        </p>
      </div>
      {/* El aviso flota justo encima de la barra inferior, sin ocupar sitio. */}
      <div className="fixed inset-x-0 bottom-23 z-20 mx-auto w-full max-w-lg">
        <PanelNotice />
      </div>
      <CategorySheet
        open={sheet.isOpen}
        visit={sheet.visit}
        menu={menu}
        category={sheet.category}
        onClose={sheet.close}
        onSaved={handleSaved}
        onDeleted={handleDeleted}
        onStale={reload}
      />
    </main>
  );
}

/** Estado de la hoja de crear y editar. */
function useCategorySheet(dismissNotice: () => void) {
  /** La categoría se conserva al cerrar: la hoja sigue pintada mientras sale. */
  const [state, setState] = useState<{ isOpen: boolean; visit: number; category?: Category }>({
    isOpen: false,
    visit: 0,
  });
  const close = () => setState((current) => ({ ...current, isOpen: false }));

  // Next conserva oculta la pantalla: al volver, la hoja no debe seguir abierta.
  useLayoutEffect(() => () => setState((current) => ({ ...current, isOpen: false })), []);

  return {
    ...state,
    close,
    /** Sin categoría, la hoja crea una nueva. */
    open(category?: Category) {
      // Los avisos anteriores no pertenecen a esta hoja.
      dismissNotice();
      setState((current) => ({ isOpen: true, visit: current.visit + 1, category }));
    },
  };
}

/**
 * Cambios de orden: se ven al instante y se deshacen si no se pueden guardar. Solo avisan
 * si fallan: el resultado ya está a la vista.
 */
function useCategoryOrder(
  menu: MenuSnapshot,
  reload: () => Promise<void>,
  showNotice: (key: NoticeKey) => void,
) {
  /** Orden todavía sin confirmar; manda sobre el de la carta leída. */
  const [pending, setPending] = useState<string[] | null>(null);
  /** Número del último cambio pedido. */
  const latestRef = useRef(0);

  const stored = [...menu.categories].sort((a, b) => a.order - b.order);
  const categories = pending
    ? [...stored].sort((a, b) => pending.indexOf(a.id) - pending.indexOf(b.id))
    : stored;

  async function move(id: string, toIndex: number) {
    const orderedIds = moveCategory(
      categories.map((category) => category.id),
      id,
      toIndex,
    );
    const request = ++latestRef.current;
    setPending(orderedIds);
    // Vuelve a mandar la carta leída, salvo que haya un cambio posterior.
    const settle = () => {
      if (latestRef.current === request) setPending(null);
    };

    try {
      await getMenuRepository().reorderCategories(menu.restaurant.id, orderedIds);
    } catch (error) {
      showNotice(error instanceof StorageFullError ? "storageFull" : "saveError");
      // Se relee antes de soltar el orden: puede haber cambiado desde otra pestaña.
      await reload().then(settle, settle);
      return;
    }
    // Ya está guardado: si no se puede releer, se mantiene el orden nuevo.
    await reload().then(settle, () => {});
  }

  return { categories, move };
}

/** Al mover con el teclado, el foco sigue al asa de la categoría movida. */
function useHandleFocus(listRef: RefObject<HTMLUListElement | null>, ids: string[]) {
  const movedRef = useRef<string | null>(null);
  const order = ids.join();

  useLayoutEffect(() => {
    const id = movedRef.current;
    if (!id) return;
    const handle = listRef.current?.querySelector<HTMLButtonElement>(
      `[data-category="${CSS.escape(id)}"] [data-handle]`,
    );
    // Si el foco ya está en otra parte, no se le quita.
    const active = document.activeElement;
    if (active === document.body || active === handle) handle?.focus();
  }, [listRef, order]);

  // Next conserva oculta la pantalla: al volver no debe saltar el foco.
  useLayoutEffect(
    () => () => {
      movedRef.current = null;
    },
    [],
  );

  return (id: string) => {
    movedRef.current = id;
  };
}
