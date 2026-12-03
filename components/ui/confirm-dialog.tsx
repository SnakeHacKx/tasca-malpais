"use client";

import { useEffect, useId, useRef, type MouseEvent } from "react";
import { lockPageScroll } from "./bottom-sheet";
import { Button } from "./button";

/** El fondo atenuado es parte del `<dialog>`: sus clics caen fuera del rectángulo del panel. */
function isOnBackdrop({ target, currentTarget, clientX, clientY }: MouseEvent) {
  if (target !== currentTarget) return false;
  const { left, right, top, bottom } = currentTarget.getBoundingClientRect();
  return clientX < left || clientX > right || clientY < top || clientY > bottom;
}

/**
 * Pregunta antes de una acción que no se puede deshacer (Figma A5 11:6569). Sobre
 * `<dialog>` modal: el fondo inerte y la devolución del foco son los nativos.
 */
export function ConfirmDialog({
  open,
  title,
  message,
  cancelLabel,
  confirmLabel,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  message: string;
  cancelLabel: string;
  confirmLabel?: string;
  /** También con Esc o al tocar el fondo. */
  onCancel: () => void;
  /** Sin ella, el diálogo solo informa y tiene un único botón, el de cancelar. */
  onConfirm?: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  // Un gesto que empieza dentro del panel y acaba en el fondo no lo cierra.
  const pressedBackdropRef = useRef(false);
  const id = useId();
  const titleId = `${id}-title`;
  const messageId = `${id}-message`;

  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    const unlock = lockPageScroll(dialog);
    // El foco va al primer botón, el de cancelar.
    dialog.showModal();
    return () => {
      dialog.close();
      unlock();
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={messageId}
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
      // El navegador puede cerrar el diálogo aunque se cancele `cancel` (Esc repetido).
      onClose={(event) => {
        if (open && !event.currentTarget.open) onCancel();
      }}
      onPointerDown={(event) => {
        pressedBackdropRef.current = isOnBackdrop(event);
      }}
      onClick={(event) => {
        if (pressedBackdropRef.current && isOnBackdrop(event)) onCancel();
      }}
      className="m-auto max-h-[85dvh] w-[calc(100%-3rem)] max-w-sm overflow-y-auto overscroll-contain rounded-2xl bg-surface text-text backdrop:bg-text/40"
    >
      <div className="flex flex-col gap-5 p-6">
        <div className="flex flex-col gap-3 wrap-break-word">
          <h2 id={titleId} className="font-display text-h1">
            {title}
          </h2>
          <p id={messageId} className="text-body text-text-secondary">
            {message}
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="secondary" large onClick={onCancel} className="min-w-0 flex-1">
            {cancelLabel}
          </Button>
          {onConfirm && (
            <Button variant="danger" large onClick={onConfirm} className="min-w-0 flex-1">
              {confirmLabel}
            </Button>
          )}
        </div>
      </div>
    </dialog>
  );
}
