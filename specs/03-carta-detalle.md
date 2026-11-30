# SPEC 03 — Carta pública: detalle del plato

> **Status:** Implemented
> **Depends on:** SPEC 01, SPEC 02
> **Date:** 2026-11-29
> **Objective:** Al pulsar una tarjeta de plato se abre una hoja inferior con la foto, el nombre, el precio, la descripción y los alérgenos del plato. La hoja se cierra con ×, Esc, toque en el fondo, arrastre o el botón Atrás, y queda reflejada en la URL con `?plato=<id>`.

## Por qué existe esta spec

La spec 02 dejó las tarjetas sin clicar y movió P3 aquí. En vez de juntar el detalle con el filtro de alérgenos (P4–P6), se separan en dos cortes verticales. La 03 construye la hoja inferior genérica (`BottomSheet`), y la siguiente spec, la del filtro, la reutiliza. Por eso cambia el roadmap de `CLAUDE.md`: `03-carta-detalle` (P3), `04-carta-filtro-alergenos` (P4–P6), el admin pasa a ser `05`–`07` y los pedidos, `08`.

Figma cubierto: P3 `8:5536` (hoja `8:5780`: asa `8:5781`, foto `8:5784` con el botón de cierre `8:5786`, nombre y precio `8:5790`, descripción `8:5799`, alérgenos `8:5800` con filas del maestro `15:2917`; fondo atenuado `8:5779`). Maestros (`15:4057`): Tarjeta de plato `15:3876` e iconos de interfaz `15:4059` (`x`).

## Scope
/usa
**In:**

- Tarjeta de plato clicable, también las agotadas, como botón accesible con el nombre del plato.
- Componente genérico `BottomSheet` sobre `<dialog>` nativo con `showModal()`: fondo `text` al 40 %, asa, esquinas superiores redondeadas, alto según el contenido hasta un máximo del 85 % de la ventana (`dvh`) y scroll interno.
- Animación de entrada y salida desde abajo, sin animación con `prefers-reduced-motion`.
- La página de debajo no hace scroll mientras la hoja está abierta.
- Formas de cerrar: botón ×, Esc, toque en el fondo, arrastre hacia abajo desde el asa o la foto, y el botón Atrás.
- Arrastre: la hoja sigue al dedo y se cierra si baja más del 25 % de su alto o con un gesto rápido hacia abajo; si no, vuelve a su sitio.
- Contenido del detalle (`DishDetail`): foto 4:3 con el botón × encima, etiqueta "Recomendado" o "Agotado" (con la misma regla que la tarjeta), nombre, precio, descripción completa y la sección "Alérgenos". La sección es una fila de 44 px por alérgeno (icono de 24 px y nombre traducido) en el orden del plato, o el texto "Sin alérgenos declarados".
- URL sincronizada:
  - Al abrir se hace `pushState` con `?plato=<id>`.
  - Atrás cierra la hoja.
  - Cerrar con ×, Esc, el fondo o el arrastre hace `history.back()` si la entrada la creó la hoja, o `replaceState` si no.
  - Un enlace con `?plato=<id>` abre la hoja tras montar.
  - Un id inexistente se elimina de la URL sin mostrar nada. Solo se da por inexistente cuando la carta guardada ya ha cargado.
- Textos `menu.detail.*` en `messages/{es,en}.json`.
- Roadmap de `CLAUDE.md` actualizado (03 detalle, 04 filtro, 05–07 admin, 08 pedidos).

**Out of scope (para otras specs):**

- Filtro de alérgenos, su botón, su hoja, banner de filtro activo, cabecera compacta y pantalla sin resultados (P4–P6): spec 04.
- Añadir al pedido, cantidades o notas (fase 2).
- Navegar entre platos desde la hoja (anterior/siguiente) y botón de compartir.
- Ruta propia del detalle (`/[locale]/[restaurant]/plato/[id]`) y metadatos Open Graph por plato.
- Runner de tests: se verifica a mano.
- Modo oscuro.

## Data model

Esta feature no introduce datos nuevos de dominio. Reutiliza `Dish`, `ALLERGENS` y `formatPrice` de las specs 01 y 02.

Estado de UI y contratos nuevos:

```ts
// components/ui/bottom-sheet.tsx
type BottomSheetProps = {
  open: boolean;
  /** Se llama con ×, Esc, toque en el fondo o arrastre; el padre decide cómo cerrar. */
  onClose: () => void;
  /** id del título, para aria-labelledby. */
  labelledBy: string;
  children: React.ReactNode;
};
// Exporta `useSheetDragHandle()`: devuelve los props de pointer que el contenido pone en
// la zona arrastrable además del asa (la foto, en el detalle).

// components/menu/use-dish-param.ts
/** Sincroniza el plato abierto con `?plato=<id>` usando window.history (sin useSearchParams). */
function useDishParam(dishIds: readonly string[], ready: boolean): {
  dishId: string | null;
  open: (id: string) => void;
  close: () => void;
};

// lib/data/use-menu.ts
/** `ready` pasa a `true` cuando ya se ha consultado el repositorio (con éxito o sin él). */
function useMenu(initial: MenuSnapshot): { menu: MenuSnapshot; ready: boolean };
```

Convenciones:

- El parámetro de URL es `plato`, igual en los dos idiomas. El cambio de idioma no lo conserva.
- Las entradas de historial creadas por la hoja se marcan con `history.state.dishSheet = true` para saber si cerrar con `back()` o con `replaceState`.
- Se lee `window.location` tras montar, no en el render, para no romper el prerender con `cacheComponents` ni provocar diferencias de hidratación.
- El foco vuelve a la tarjeta al cerrar (comportamiento nativo de `<dialog>`). Al abrir, el foco va al botón ×.

Textos nuevos (namespace `menu.detail`):

| clave | es | en |
|---|---|---|
| `allergens` | Alérgenos | Allergens |
| `noAllergens` | Sin alérgenos declarados | No declared allergens |
| `close` | Cerrar | Close |

Los textos `noAllergens` y todo el `en` no vienen de Figma: los revisa el usuario al aprobar.

## Implementation plan

1. **Roadmap y textos.** Actualizar en `CLAUDE.md` la lista de specs previstas (`02-carta-navegacion` P1–P2, `03-carta-detalle` P3, `04-carta-filtro-alergenos` P4–P6, `05-admin-auth` A1–A2, `06-admin-platos` A3–A5, `07-admin-categorias-restaurante-qr` A6–A9, `08-pedidos` fase 2). Añadir `menu.detail` a los dos `messages/*.json`. Verificación: `corepack pnpm build` pasa.
2. **Hoja inferior.** Crear `components/ui/bottom-sheet.tsx`:
   - `<dialog>` con `showModal()` cuando `open` es `true`.
   - `::backdrop` con `text` al 40 %, asa de 32×4 px y esquinas superiores de 24 px.
   - `max-h-[85dvh]` y contenido con `overflow-y-auto`.
   - Entrada y salida con transición CSS (`@starting-style`), anulada con `prefers-reduced-motion`.
   - Cierre con Esc (evento `cancel`) y con toque fuera del panel.
   - Bloqueo del scroll de `html` mientras está abierta.

   Verificación: compila; se prueba en el paso 3.
3. **Detalle y tarjeta clicable.** Crear `components/menu/dish-detail.tsx` con el contenido de P3 (foto con `next/image`, botón × de 44 px con `X` de lucide, etiqueta, nombre `text-h2`, precio `text-price` con `formatPrice`, descripción, lista de alérgenos o texto vacío). Convertir `DishCard` en botón (`onSelect`) y guardar en `MenuView` el plato abierto con estado local (todavía sin URL). Verificación: pulsar "Bienmesabe" abre la hoja con sus 3 alérgenos y la cierran ×, Esc y el fondo.
4. **Arrastrar para cerrar.** En `BottomSheet`, usar pointer events sobre el asa y la zona marcada (la foto):
   - Durante el gesto, `translateY` sigue al dedo, sin poder subir más arriba de su posición.
   - Al soltar se cierra si el desplazamiento supera el 25 % del alto o la velocidad pasa de 0,5 px/ms; si no, vuelve con transición.
   - `touch-action: none` solo en esas zonas.

   Verificación: los criterios de arrastre.
5. **URL.** Crear `components/menu/use-dish-param.ts` y usarlo en `MenuView` en lugar del estado local:
   - Abrir hace `pushState` y marca la entrada.
   - Escuchar `popstate`.
   - Al montar, leer `?plato=` y, si el id no existe en `menu.dishes` una vez que `useMenu` está `ready`, quitarlo con `replaceState`.

   Verificación: los criterios de URL y del botón Atrás.

## Acceptance criteria

- [ ] `corepack pnpm lint` y `corepack pnpm build` terminan sin errores ni warnings nuevos.
- [ ] Todas las tarjetas, incluida "Ropa vieja" (agotada), son botones con el nombre del plato como nombre accesible y miden al menos 44 px de alto.
- [ ] Pulsar "Bienmesabe" abre una hoja con su foto, "Bienmesabe", "5,50 €", la descripción y la sección "Alérgenos" con Frutos de cáscara, Huevos y Lácteos en ese orden, cada uno con su icono.
- [ ] En `/en/tasca-malpais` la misma hoja muestra "€5.50", "Allergens" y los nombres en inglés.
- [ ] "Papas arrugadas con mojo rojo y verde" muestra "Sin alérgenos declarados" en lugar de la lista.
- [ ] "Queso asado con mojo y miel de palma" muestra la etiqueta "Recomendado" en la hoja; "Ropa vieja" muestra "Agotado" y la hoja no aparece atenuada.
- [ ] El fondo se oscurece, la carta de debajo no se desplaza con la hoja abierta y la hoja no supera el 85 % del alto de la ventana (el contenido sobrante hace scroll dentro).
- [ ] Al abrir, el foco está en el botón ×; Tab no llega a la carta de debajo (puede salir hacia el navegador, como en cualquier `<dialog>` modal nativo); al cerrar, el foco vuelve a la tarjeta pulsada.
- [ ] La hoja se cierra con ×, con Esc y con un toque en el fondo oscuro.
- [ ] Arrastrar el asa o la foto más de un cuarto del alto de la hoja la cierra; arrastrarla un poco y soltar la devuelve a su sitio; arrastrar sobre la descripción hace scroll y no mueve la hoja.
- [ ] Al abrir "Bienmesabe" la URL pasa a `/es/tasca-malpais?plato=bienmesabe`; al cerrar vuelve a `/es/tasca-malpais`.
- [ ] Con la hoja abierta, el botón Atrás del navegador la cierra y deja la carta en el mismo punto de scroll.
- [ ] Cargar `/es/tasca-malpais?plato=bienmesabe` abre la hoja tras cargar, y al cerrarla la URL queda en `/es/tasca-malpais` sin salir de la web.
- [ ] Cargar `/es/tasca-malpais?plato=no-existe` no abre nada y la URL queda en `/es/tasca-malpais`.
- [ ] Cargar `?plato=<id>` con un plato que solo existe en la carta de `localStorage` abre su hoja.
- [ ] Con `prefers-reduced-motion: reduce` la hoja aparece y desaparece sin animación.
- [ ] No hay colores hexadecimales ni tamaños de fuente sueltos en `app/` y `components/`; ningún archivo de `app/` ni `components/` importa `local-repository.ts`.
- [ ] A 390×844 la hoja abierta sobre "Bienmesabe" se corresponde con P3 `8:5536`, salvo que la hoja se ajusta a su contenido y la barra no tiene botón de filtro.
- [ ] `CLAUDE.md` lista el roadmap nuevo (03 detalle P3, 04 filtro P4–P6, admin desde 05).

## Decisions

- **Sí:** la 03 cubre solo P3 y el filtro (P4–P6) va en la 04. Así cada corte es pequeño y enseñable, y la hoja se prueba antes de reutilizarla. **No:** P3–P6 juntas, porque serían cinco piezas de UI y la persistencia del filtro en una sola spec.
- **Sí:** `<dialog>` nativo con `showModal()`, que trae gratis el foco atrapado, Esc, el fondo inerte y la devolución del foco. **No:** la librería `vaul`, porque sería una dependencia más para una sola hoja. El arrastre se implementa a mano.
- **Sí:** arrastre solo desde el asa y la foto, para no competir con el scroll del texto. **No:** arrastrar desde toda la hoja, que tiene casos frágiles con el scroll interno.
- **Sí:** `?plato=<id>` con `pushState`. El botón Atrás del móvil cierra la hoja en lugar de salir de la carta, y el enlace se puede compartir. Sigue sin ser una ruta, como pide `CLAUDE.md`. **No:** estado solo en React, porque el gesto Atrás sacaría de la carta.
- **Sí:** `window.history` y `popstate` directamente. **No:** `useSearchParams`, que con `cacheComponents` obliga a meter la vista en Suspense y saca la carta del prerender.
- **Sí:** los enlaces con `?plato=` abren la hoja tras montar y se cierran con `replaceState`. **No:** ignorarlos.
- **Sí:** `useMenu` expone `ready` y un id desconocido no se borra hasta entonces, porque la carta llega en dos tiempos (seed y después `localStorage`). **No:** comprobarlo contra la carta inicial, que descartaría los platos creados en ese navegador.
- **Sí:** los platos agotados también abren el detalle, con la etiqueta "Agotado": quien lee puede querer ver qué lleva. **No:** tarjetas agotadas sin clicar.
- **Sí:** el texto "Sin alérgenos declarados" cuando el plato no tiene alérgenos. **No:** ocultar la sección, porque en una carta la ausencia de información de alérgenos se debe decir explícitamente.
- **Sí:** la hoja se ajusta a su contenido hasta el 85 % de la ventana. **No:** el alto fijo de 717 px de Figma, que deja un hueco vacío con platos de texto corto.
- **Sí:** la etiqueta del detalle sigue la misma regla que la tarjeta (agotado gana a recomendado). Figma P3 no muestra ninguna etiqueta porque el plato de ejemplo no la tiene.

## Risks

| Riesgo | Mitigación |
|---|---|
| `pushState` manual puede chocar con el router de Next (App Router sincroniza `history.pushState` nativo desde 14.1) | Usar solo `?plato=` sobre la misma ruta y comprobar que cambiar de idioma con la hoja cerrada sigue funcionando. Si el router interfiere, el estado se guarda en `history.state` además del parámetro. |
| El bloqueo de scroll con `overflow: hidden` en iOS Safari puede saltar al principio de la página | Guardar y restaurar `scrollY` al cerrar; el criterio de Atrás lo comprueba. |
| iOS Safari desplaza a veces la página pese a `overflow: hidden` (visto en un iPhone) | Cancelar `touchmove` cuando el gesto no tiene nada que desplazar dentro de la hoja; el zoom con dos dedos sigue permitido. |
| `@starting-style` y la transición de salida de `<dialog>` no existen en navegadores antiguos | Sin soporte, la hoja aparece y desaparece sin animación; la función no se pierde. |
| El arrastre con pointer events entra en conflicto con el scroll en Android | `touch-action: none` solo en el asa y la foto; el resto conserva el scroll nativo. |
| El texto "Sin alérgenos declarados" y el copy en inglés no son de Figma | Se marcan para revisión al aprobar la spec. |

## What is **not** in this spec

- Filtro de alérgenos y todo P4–P6 (spec 04).
- Pedidos, cantidades o notas desde la hoja (fase 2).
- Navegación entre platos, compartir, ruta propia del detalle y Open Graph por plato.
- Runner de tests automáticos y modo oscuro.

Cada uno de esos puntos, si se hace, va en su propia spec.
