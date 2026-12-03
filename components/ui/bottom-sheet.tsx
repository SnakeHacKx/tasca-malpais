"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  type HTMLAttributes,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";

type BottomSheetProps = {
  open: boolean;
  /**
   * Se llama con ×, Esc, arrastre o, si `closeOnBackdrop`, toque en el fondo; el padre
   * decide cómo cerrar. Devuelve `false` si la hoja se queda abierta.
   */
  onClose: () => void | false;
  /** id del título, para aria-labelledby. */
  labelledBy: string;
  /** `false` = tocar el fondo no cierra. Por defecto, `true`. */
  closeOnBackdrop?: boolean;
  /**
   * Debe seguir montado al cerrar, mientras dura la animación de salida.
   * El elemento con `data-autofocus` recibe el foco al abrir.
   */
  children: ReactNode;
};

/** Arrastrar hacia abajo cierra si pasa de esta fracción del alto de la hoja… */
const CLOSE_DISTANCE_RATIO = 0.25;
/** …o si al soltar baja más rápido que esto, en px/ms. */
const CLOSE_VELOCITY = 0.5;
/** Tramo final del gesto con el que se mide la velocidad. */
const VELOCITY_WINDOW_MS = 100;

type Drag = {
  pointerId: number;
  startY: number;
  /** Posiciones recientes del puntero, de la más antigua a la más nueva. */
  samples: { y: number; time: number }[];
};

type DragHandleProps = Pick<
  HTMLAttributes<HTMLElement>,
  "onPointerDown" | "onPointerMove" | "onPointerUp" | "onPointerCancel" | "onDragStart" | "style"
>;

const DragHandleContext = createContext<DragHandleProps | null>(null);

/** Props que convierten un elemento del contenido en zona de arrastre, como el asa. */
export function useSheetDragHandle() {
  const props = useContext(DragHandleContext);
  if (!props) throw new Error("useSheetDragHandle solo funciona dentro de BottomSheet");
  return props;
}

function addSample(drag: Drag, { clientY, timeStamp }: PointerEvent) {
  drag.samples = [
    ...drag.samples.filter(({ time }) => timeStamp - time <= VELOCITY_WINDOW_MS),
    { y: clientY, time: timeStamp },
  ];
}

/** Velocidad vertical del tramo final, en px/ms; positiva hacia abajo. */
function dragVelocity({ samples }: Drag) {
  const first = samples[0];
  const last = samples[samples.length - 1];
  return last.time > first.time ? (last.y - first.y) / (last.time - first.time) : 0;
}

/** Quita la posición del arrastre: la hoja vuelve, con transición, a la que marcan sus clases. */
function releaseSheet(dialog: HTMLDialogElement) {
  dialog.style.transition = "";
  dialog.style.translate = "";
}

/**
 * Impide que la página se desplace bajo una hoja o un diálogo; `scroller` conserva su
 * scroll propio.
 * Devuelve la función que lo deshace.
 */
export function lockPageScroll(scroller: Element) {
  const root = document.documentElement;
  const { overflow } = root.style;
  const { scrollY } = window;
  root.style.overflow = "hidden";

  // iOS Safari desplaza a veces la página con el dedo pese a `overflow: hidden`: se
  // cancelan los gestos que no tienen nada que desplazar dentro de la hoja.
  const blockTouchScroll = (event: TouchEvent) => {
    // Pellizcar para ampliar, y moverse por la página ampliada, siguen permitidos.
    if (event.touches.length > 1 || (window.visualViewport?.scale ?? 1) > 1) return;
    const scrollsInside =
      scroller.contains(event.target as Node) && scroller.scrollHeight > scroller.clientHeight;
    if (!scrollsInside) event.preventDefault();
  };
  document.addEventListener("touchmove", blockTouchScroll, { passive: false });

  return () => {
    document.removeEventListener("touchmove", blockTouchScroll);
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
 * El fondo inerte y la devolución del foco son los nativos.
 */
export function BottomSheet({
  open,
  onClose,
  labelledBy,
  closeOnBackdrop = true,
  children,
}: BottomSheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  // Un gesto que empieza dentro del panel y acaba en el fondo no cierra la hoja.
  const pressedBackdropRef = useRef(false);
  const dragRef = useRef<Drag | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    const content = contentRef.current;
    if (!open || !dialog || !content) return;

    const unlock = lockPageScroll(content);
    dialog.showModal();
    // Con scroll interno, Chrome enfocaría el contenedor en lugar de su primer botón.
    dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    // El navegador conserva el scroll de la apertura anterior.
    content.scrollTo({ top: 0, behavior: "instant" });

    return () => {
      dragRef.current = null;
      // Si se cierra arrastrando, la salida parte de donde se soltó.
      releaseSheet(dialog);
      dialog.close();
      unlock();
    };
  }, [open]);

  const dragHandle: DragHandleProps = {
    onPointerDown: (event) => {
      if (!event.isPrimary || event.button !== 0) return;
      // Los controles que haya sobre la zona, como ×, siguen siendo pulsables.
      if ((event.target as Element).closest("button, a")) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      dragRef.current = { pointerId: event.pointerId, startY: event.clientY, samples: [] };
      addSample(dragRef.current, event);
    },
    onPointerMove: (event) => {
      const drag = dragRef.current;
      const dialog = ref.current;
      if (!dialog || drag?.pointerId !== event.pointerId) return;
      addSample(drag, event);
      // La hoja sigue al dedo, sin subir por encima de su posición.
      dialog.style.transition = "none";
      dialog.style.translate = `0 ${Math.max(0, event.clientY - drag.startY)}px`;
    },
    onPointerUp: (event) => {
      const drag = dragRef.current;
      const dialog = ref.current;
      if (!dialog || drag?.pointerId !== event.pointerId) return;
      addSample(drag, event);
      dragRef.current = null;
      const distance = event.clientY - drag.startY;
      const closes =
        distance > dialog.offsetHeight * CLOSE_DISTANCE_RATIO ||
        (distance > 0 && dragVelocity(drag) > CLOSE_VELOCITY);
      // Si no se cierra, la hoja vuelve a su sitio.
      if (!closes || onClose() === false) releaseSheet(dialog);
    },
    onPointerCancel: (event) => {
      if (!ref.current || dragRef.current?.pointerId !== event.pointerId) return;
      dragRef.current = null;
      releaseSheet(ref.current);
    },
    // El arrastre nativo de imágenes cancelaría el gesto con ratón.
    onDragStart: (event) => event.preventDefault(),
    style: { touchAction: "none", userSelect: "none" },
  };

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
        const dialog = event.currentTarget;
        if (!open || dialog.open) return;
        // Se reabre antes de avisar: lo que abra el padre debe quedar por encima.
        dialog.showModal();
        onClose();
      }}
      onPointerDown={(event) => {
        pressedBackdropRef.current = isOnBackdrop(event);
      }}
      onClick={(event) => {
        if (closeOnBackdrop && pressedBackdropRef.current && isOnBackdrop(event)) onClose();
      }}
      className="fixed inset-x-0 top-auto bottom-0 mx-auto max-h-[85dvh] w-full max-w-lg translate-y-full flex-col overflow-hidden rounded-t-3xl bg-surface text-text shadow-bar transition-[translate,overlay,display] transition-discrete duration-300 ease-out backdrop:bg-text/0 backdrop:transition-[background-color,overlay,display] backdrop:transition-discrete backdrop:duration-300 open:flex open:translate-y-0 open:backdrop:bg-text/40 motion-reduce:transition-none motion-reduce:backdrop:transition-none starting:open:translate-y-full starting:open:backdrop:bg-text/0"
    >
      <div
        {...dragHandle}
        aria-hidden="true"
        className="flex h-6 shrink-0 items-center justify-center"
      >
        <span className="h-1 w-8 rounded-full bg-border" />
      </div>
      <div ref={contentRef} className="min-h-0 overflow-y-auto overscroll-contain">
        <DragHandleContext value={dragHandle}>{children}</DragHandleContext>
      </div>
    </dialog>
  );
}
