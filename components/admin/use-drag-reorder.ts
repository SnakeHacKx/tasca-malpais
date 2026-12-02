import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type PointerEvent,
} from "react";

/** Distancia a la que la página empieza a desplazarse; abajo incluye la barra inferior. */
const EDGE_TOP = 64;
const EDGE_BOTTOM = 144;
/** Desplazamiento por fotograma. */
const SCROLL_STEP = 8;

type Box = { top: number; height: number };

type Session = {
  id: string;
  pointerId: number;
  startY: number;
  startScroll: number;
  pointerY: number;
  /** Posición y alto de cada elemento al empezar. */
  boxes: Box[];
  from: number;
  to: number;
  frame: number;
};

type Drag = {
  id: string;
  from: number;
  to: number;
  /** Desplazamiento del elemento arrastrado. */
  offset: number;
  /** Hueco que abren o cierran los demás. */
  step: number;
};

export type DragHandleProps = Pick<
  HTMLAttributes<HTMLElement>,
  "onPointerDown" | "onPointerMove" | "onPointerUp" | "onPointerCancel" | "onLostPointerCapture"
>;

/**
 * Reordena arrastrando una lista vertical desde un asa. Mientras dura el gesto solo se
 * desplazan los elementos; el orden cambia al soltar, con `onDrop`.
 * Los elementos son los hijos directos de `listRef`, en el orden de `ids`.
 */
export function useDragReorder(ids: string[], onDrop: (id: string, toIndex: number) => void) {
  const listRef = useRef<HTMLUListElement>(null);
  const sessionRef = useRef<Session | null>(null);
  const stopRef = useRef<() => void>(() => {});
  const [drag, setDrag] = useState<Drag | null>(null);

  // Next conserva oculta la pantalla: un arrastre a medias se abandona.
  useLayoutEffect(() => () => stopRef.current(), []);

  function update() {
    const session = sessionRef.current;
    if (!session) return;
    const { boxes, from } = session;
    const own = boxes[from];
    const last = boxes[boxes.length - 1];
    const moved = session.pointerY - session.startY + window.scrollY - session.startScroll;
    // No se sale de la lista.
    const offset = Math.min(
      Math.max(moved, boxes[0].top - own.top),
      last.top + last.height - own.top - own.height,
    );
    // Adelanta a un vecino cuando el borde que avanza pasa su centro.
    const edge = own.top + offset + (offset > 0 ? own.height : 0);
    session.to = boxes.filter((box, i) => i !== from && box.top + box.height / 2 < edge).length;
    const gap = boxes.length > 1 ? boxes[1].top - boxes[0].top - boxes[0].height : 0;
    setDrag({ id: session.id, from, to: session.to, offset, step: own.height + gap });
  }

  function start(id: string, event: PointerEvent<HTMLElement>) {
    const list = listRef.current;
    if (sessionRef.current || !list || !event.isPrimary || event.button !== 0) return;
    const from = ids.indexOf(id);
    if (from === -1) return;
    event.currentTarget.setPointerCapture(event.pointerId);

    const session: Session = {
      id,
      pointerId: event.pointerId,
      startY: event.clientY,
      startScroll: window.scrollY,
      pointerY: event.clientY,
      boxes: Array.from(list.children as HTMLCollectionOf<HTMLElement>, (item) => ({
        top: item.offsetTop,
        height: item.offsetHeight,
      })),
      from,
      to: from,
      frame: 0,
    };
    sessionRef.current = session;

    const autoScroll = () => {
      const direction =
        session.pointerY < EDGE_TOP ? -1 : session.pointerY > innerHeight - EDGE_BOTTOM ? 1 : 0;
      // Solo hacia donde se está arrastrando: tocar un asa junto al borde no mueve la página.
      if (direction && Math.sign(session.pointerY - session.startY) === direction) {
        const before = window.scrollY;
        window.scrollBy(0, direction * SCROLL_STEP);
        if (window.scrollY !== before) update();
      }
      session.frame = requestAnimationFrame(autoScroll);
    };
    session.frame = requestAnimationFrame(autoScroll);

    const onKeyDown = (key: KeyboardEvent) => {
      if (key.key === "Escape") stopRef.current();
    };
    window.addEventListener("keydown", onKeyDown);

    stopRef.current = () => {
      cancelAnimationFrame(session.frame);
      window.removeEventListener("keydown", onKeyDown);
      sessionRef.current = null;
      stopRef.current = () => {};
      setDrag(null);
    };
    update();
  }

  const isActive = (event: PointerEvent) => sessionRef.current?.pointerId === event.pointerId;

  const handleProps = (id: string): DragHandleProps => ({
    onPointerDown: (event) => start(id, event),
    onPointerMove: (event) => {
      if (!isActive(event)) return;
      sessionRef.current!.pointerY = event.clientY;
      update();
    },
    onPointerUp: (event) => {
      if (!isActive(event)) return;
      const { from, to } = sessionRef.current!;
      stopRef.current();
      if (to !== from) onDrop(id, to);
    },
    onPointerCancel: (event) => {
      if (isActive(event)) stopRef.current();
    },
    onLostPointerCapture: (event) => {
      if (isActive(event)) stopRef.current();
    },
  });

  /** Desplazamiento del elemento `index` mientras se arrastra. */
  function itemStyle(index: number): CSSProperties | undefined {
    if (!drag) return undefined;
    const { from, to, offset, step } = drag;
    const shift =
      index === from
        ? offset
        : index > from && index <= to
          ? -step
          : index < from && index >= to
            ? step
            : 0;
    return { transform: `translateY(${shift}px)` };
  }

  return { listRef, draggingId: drag?.id ?? null, handleProps, itemStyle };
}
