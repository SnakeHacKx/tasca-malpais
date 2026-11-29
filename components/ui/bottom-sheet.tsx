"use client";

import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";

type BottomSheetProps = {
  open: boolean;
  /** Se llama con ×, Esc, toque en el fondo o arrastre; el padre decide cómo cerrar. */
  onClose: () => void;
  /** id del título, para aria-labelledby. */
  labelledBy: string;
  /**
   * Debe seguir montado al cerrar, mientras dura la animación de salida.
   * El elemento con `data-autofocus` recibe el foco al abrir.
   */
  children: ReactNode;
};

/** Impide que la página se desplace bajo la hoja. Devuelve la función que lo deshace. */
function lockPageScroll() {
  const root = document.documentElement;
  const { overflow } = root.style;
  const { scrollY } = window;
  root.style.overflow = "hidden";

  return () => {
    root.style.overflow = overflow;
    // iOS Safari puede saltar al principio de la página al bloquear el scroll.
    if (window.scrollY !== scrollY) window.scrollTo({ top: scrollY, behavior: "instant" });
  };
}

/** El fondo atenuado es parte del `<dialog>`: sus clics caen fuera del rectángulo del panel. */
function isOnBackdrop({ target, currentTarget, clientX, clientY }: MouseEvent) {
  if (target !== currentTarget) return false;
  const { left, right, top, bottom } = currentTarget.getBoundingClientRect();
  return clientX < left || clientX > right || clientY < top || clientY > bottom;
}

/**
 * Hoja inferior sobre `<dialog>` modal (Figma 8:5780, asa 8:5781, fondo 8:5779).
 * El foco atrapado, el fondo inerte y la devolución del foco son los nativos.
 */
export function BottomSheet({ open, onClose, labelledBy, children }: BottomSheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  // Un gesto que empieza dentro del panel y acaba en el fondo no cierra la hoja.
  const pressedBackdropRef = useRef(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;

    const unlock = lockPageScroll();
    dialog.showModal();
    // Con scroll interno, Chrome enfocaría el contenedor en lugar de su primer botón.
    dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    // El navegador conserva el scroll de la apertura anterior.
    contentRef.current?.scrollTo({ top: 0, behavior: "instant" });

    return () => {
      dialog.close();
      unlock();
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // El navegador puede cerrar el diálogo aunque se cancele `cancel` (Esc repetido).
      onClose={(event) => {
        if (open && !event.currentTarget.open) onClose();
      }}
      onPointerDown={(event) => {
        pressedBackdropRef.current = isOnBackdrop(event);
      }}
      onClick={(event) => {
        if (pressedBackdropRef.current && isOnBackdrop(event)) onClose();
      }}
      className="fixed inset-x-0 top-auto bottom-0 mx-auto max-h-[85dvh] w-full max-w-lg translate-y-full flex-col overflow-hidden rounded-t-3xl bg-surface text-text shadow-bar transition-[translate,overlay,display] transition-discrete duration-300 ease-out backdrop:bg-text/0 backdrop:transition-[background-color,overlay,display] backdrop:transition-discrete backdrop:duration-300 open:flex open:translate-y-0 open:backdrop:bg-text/40 motion-reduce:transition-none motion-reduce:backdrop:transition-none starting:open:translate-y-full starting:open:backdrop:bg-text/0"
    >
      <div aria-hidden="true" className="flex h-6 shrink-0 items-center justify-center">
        <span className="h-1 w-8 rounded-full bg-border" />
      </div>
      <div ref={contentRef} className="min-h-0 overflow-y-auto overscroll-contain">
        {children}
      </div>
    </dialog>
  );
}
