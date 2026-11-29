# SPEC 04 — Carta pública: filtro de alérgenos

> **Status:** Implemented
> **Depends on:** SPEC 01, SPEC 02, SPEC 03
> **Date:** 2026-11-29
> **Objective:** Un botón "Alérgenos" abre una hoja inferior donde quien lee marca los alérgenos que quiere evitar. Al aplicarla, la carta oculta los platos que contienen alguno, muestra un banner de filtro activo con cabecera compacta y, si no queda nada, una pantalla sin resultados.

## Por qué existe esta spec

Es el segundo corte de las hojas inferiores. Reutiliza el `BottomSheet` de la spec 03, que tiene que estar integrado en `master` antes de ejecutar `/spec-impl`.

Hay dos puntos que se apartan de lo habitual en esta hoja:

- **No se cierra al tocar el fondo.** Un toque sin querer no debe hacer perder la selección.
- **Las demás formas de cerrar no tiran el borrador.** Si se cierra con ×, Esc, el arrastre o Atrás, lo marcado sin aplicar sigue ahí al volver a abrir.

Figma cubierto:

- **P4 `8:5812`:** barra con pestañas y filtro `8:5833` (botón `15:3474`). Hoja `8:6056`: asa `8:6057`, cabecera con título y × `8:6060`, rejilla de 14 opciones `8:6064` (opción `15:2926`), acciones "Limpiar" `8:6115` y "Aplicar" `8:6117`. Fondo atenuado `8:6055`.
- **P5 `8:6121`:** cabecera compacta `8:6123`, banner de filtro activo `8:6135`, botón con contador `15:3468` y secciones filtradas `8:6151`.
- **P6 `8:6289`:** estado sin resultados `8:6316` (ilustración `8:6317`, mensaje `8:6320` y botón `8:6323`).

Maestros (`15:4057`): Botón `15:3932` e iconos de interfaz `15:4059` (`x`, `sliders-horizontal`).

## Scope

**In:**

- **Barra fija.** Una sola fila de 68 px (`--menu-bar-height`):
  - A la izquierda, fijo, el botón "Alérgenos". Con filtro activo dice "Alérgenos · N". Su nombre accesible es "Filtrar alérgenos" (con "· N").
  - Una línea separadora y, a su lado, las pestañas de categoría con su propio scroll horizontal.
  - Sin pestañas, la fila lleva solo el botón.
- **Hoja del filtro (P4) sobre `BottomSheet`:**
  - Título "Ocultar platos con…" y botón ×.
  - Los 14 alérgenos en dos columnas, en el orden de `ALLERGENS`. Cada uno es un botón conmutable de 64 px con icono y nombre traducido.
  - Botones "Limpiar" y "Aplicar".
  - Los dos botones quedan fijos al pie, siempre visibles, con una línea `border` encima. El resto del contenido se desplaza.
- **Borrador:**
  - Marcar o desmarcar cambia solo un borrador.
  - "Aplicar" lo convierte en el filtro activo y cierra la hoja.
  - "Limpiar" vacía el borrador sin cerrar.
  - Aplicar con el borrador vacío quita el filtro.
- **Cierre de la hoja:**
  - Se cierra con ×, Esc, arrastre (asa) y el botón Atrás. En esos casos el borrador se conserva mientras dure la carga de la página.
  - El toque en el fondo **no** la cierra.
  - Al abrir, el borrador parte de lo último que quedó marcado. Después de aplicar o de quitar el filtro, parte del filtro activo.
- **Prop nueva `closeOnBackdrop` en `BottomSheet`.** Vale `true` por defecto, así que el detalle no cambia.
- **Botón Atrás:**
  - Abrir la hoja hace `pushState` con la misma URL y marca `history.state.filterSheet = true`.
  - Atrás cierra la hoja.
  - Cerrar de otra forma hace `history.back()` si la entrada la creó la hoja.
  - No se añade ningún parámetro a la URL.
- **Regla del filtro.** Un plato se oculta si contiene al menos uno de los alérgenos marcados. Los platos agotados siguen la misma regla. Los platos sin alérgenos declarados nunca se ocultan.
- **Carta filtrada (P5):**
  - Los contadores de sección cuentan solo los platos visibles.
  - Las categorías sin platos visibles pierden su pestaña y su sección.
  - La portada grande se sustituye por la cabecera compacta: sello de 44 px, eyebrow, nombre y selector de idioma, sin foto.
  - Bajo la cabecera aparece el banner "Filtro activo: Gluten, Lácteos · Quitar", con los nombres en el orden de `ALLERGENS` separados por comas y un botón "Quitar".
- **Sin resultados (P6).** Si con el filtro no queda ningún plato:
  - Ilustración de plato vacío (dos círculos en `text-secondary`), título, texto de ayuda y botón "Quitar filtro".
  - La barra muestra solo el botón del filtro, sin pestañas.
  - El pie es el completo de siempre.
- **Scroll.** Al aplicar un filtro distinto del activo, o al quitarlo, la página vuelve arriba del todo sin animación.
- **Persistencia.** El filtro activo, no el borrador, se guarda en `sessionStorage`. Sobrevive a la recarga y al cambio de idioma, y desaparece al cerrar la pestaña.
- **Textos.** `menu.filter.*` en `messages/{es,en}.json`.

**Out of scope (para otras specs):**

- Filtro positivo ("solo sin gluten"), vegetariano o vegano, y búsqueda por texto.
- Guardar el filtro entre visitas (`localStorage`) o en la URL, y enlazar la hoja abierta.
- Resaltar en el detalle o en la tarjeta los alérgenos que coinciden con el filtro.
- Cabecera compacta al hacer scroll sin filtro.
- Panel de administración (specs 05–07) y pedidos (fase 2).
- Runner de tests: se verifica a mano.
- Modo oscuro.

## Data model

Esta feature no introduce datos de dominio nuevos. Reutiliza `Dish`, `AllergenId` y `ALLERGENS` de la spec 01.

Lógica pura nueva:

```ts
// lib/allergen-filter.ts
/** Un plato se ve si no contiene ninguno de los alérgenos excluidos. */
function isDishVisible(dish: Dish, excluded: ReadonlySet<AllergenId>): boolean;
/** Lee lo guardado: descarta lo que no sea un array de ids válidos y deduplica. */
function parseExcluded(raw: string | null): AllergenId[];
/** Clave de sessionStorage, por restaurante. */
const allergenFilterKey = (slug: string) => `tasca:v1:allergen-filter:${slug}`;
```

Estado de UI y contratos:

```ts
// components/menu/use-allergen-filter.ts
/** Filtro activo (persistido en sessionStorage tras montar) y borrador de la hoja (en memoria). */
function useAllergenFilter(slug: string): {
  excluded: AllergenId[];          // filtro activo, en orden de ALLERGENS
  draft: AllergenId[];
  toggleDraft: (id: AllergenId) => void;
  clearDraft: () => void;
  apply: () => void;               // draft → excluded; persiste; scroll arriba si cambia
  remove: () => void;              // excluded = [] y draft = []; persiste; scroll arriba
};

// components/menu/use-filter-sheet.ts
/** Abre y cierra la hoja del filtro con una entrada de historial propia (sin parámetro). */
function useFilterSheet(): {
  isOpen: boolean;
  open: () => void;
  /** `afterClose` se ejecuta con la hoja ya cerrada y el scroll restaurado; ahí se aplica el filtro. */
  close: (afterClose?: () => void) => void;
};

// components/ui/bottom-sheet.tsx (cambio)
type BottomSheetProps = {
  // ...los de la spec 03
  /** false = tocar el fondo no cierra. Por defecto, true. */
  closeOnBackdrop?: boolean;
};
```

Convenciones:

- Valor guardado: un JSON array de ids, por ejemplo `["gluten","milk"]`. Si `sessionStorage` no está disponible o lanza un error, el filtro vive solo en memoria.
- `sessionStorage` se lee en un efecto tras montar. El primer render coincide con el del servidor (carta sin filtrar), como en `useMenu`.
- `pushState({ filterSheet: true }, "", urlActual)` sin copiar el `history.state` de Next, por el mismo motivo que en `useDishParam`.
- Al abrir la hoja, el foco va al botón ×. Al cerrarla, vuelve al botón "Alérgenos" (comportamiento nativo de `<dialog>`).
- Cada opción es un `<button aria-pressed>`. Seleccionada: borde `primary`, fondo `primary` con opacidad baja y texto `primary`, como en Figma.

Textos nuevos (namespace `menu.filter`):

| clave | es | en |
|---|---|---|
| `button` | Alérgenos | Allergens |
| `buttonCount` | Alérgenos · {count} | Allergens · {count} |
| `buttonLabel` | Filtrar alérgenos | Filter allergens |
| `buttonLabelCount` | Filtrar alérgenos · {count} | Filter allergens · {count} |
| `title` | Ocultar platos con… | Hide dishes with… |
| `close` | Cerrar | Close |
| `clear` | Limpiar | Clear |
| `apply` | Aplicar | Apply |
| `active` | Filtro activo: {allergens} | Active filter: {allergens} |
| `remove` | Quitar | Remove |
| `emptyTitle` | Ningún plato coincide con tu filtro | No dishes match your filter |
| `emptyHelp` | Prueba con otra selección de alérgenos o vuelve a la carta completa. | Try another allergen selection or go back to the full menu. |
| `emptyAction` | Quitar filtro | Remove filter |

Todo el `en` lo revisa el usuario al aprobar, porque no viene de Figma.

## Implementation plan

1. **Lógica y textos.** Crear `lib/allergen-filter.ts` con `isDishVisible`, `parseExcluded` y `allergenFilterKey`. Añadir `menu.filter` a los dos `messages/*.json`. Verificación: `corepack pnpm build` pasa.
2. **Fondo opcional en la hoja.** Añadir `closeOnBackdrop` a `components/ui/bottom-sheet.tsx`. Verificación: la hoja del detalle se sigue cerrando al tocar el fondo.
3. **Botón, hoja y filtrado en memoria:**
   - `CategoryTabs` acepta un control fijo (`action`) delante de las pestañas y se renderiza aunque no haya pestañas. `--menu-bar-height` sigue en 68 px.
   - Crear `components/menu/allergen-filter-sheet.tsx` (P4) y `use-allergen-filter.ts`, todavía sin `sessionStorage`.
   - En `MenuView`, filtrar con `isDishVisible` antes de agrupar por categoría, que ya oculta las categorías vacías.
   - Abrir y cerrar con estado local, aún sin historial.

   Verificación: los criterios del borrador, del fondo y de "Gluten + Lácteos".
4. **Estado de filtro activo (P5 y P6):**
   - Crear `components/menu/compact-header.tsx`, que reutiliza `LanguageSwitcher` y el sello de `RestaurantHero`.
   - Crear `active-filter-banner.tsx` y `no-results.tsx`.
   - `MenuView` elige portada o cabecera compacta según haya filtro activo.
   - Volver arriba al aplicar o quitar.

   Verificación: los criterios de P5 y P6.
5. **Persistencia.** `useAllergenFilter` lee `allergenFilterKey(slug)` tras montar y escribe al aplicar y al quitar. Verificación: los criterios de recarga y de cambio de idioma.
6. **Historial.** Crear `components/menu/use-filter-sheet.ts` y usarlo en lugar del estado local. Usa `pushState` marcado, `popstate`, y `back()` al cerrar o aplicar si la entrada es suya. Verificación: los criterios del botón Atrás, incluido que siga funcionando con la hoja del detalle.

## Acceptance criteria

- [ ] `corepack pnpm lint` y `corepack pnpm build` terminan sin errores ni warnings nuevos.
- [ ] La barra fija mide 68 px y empieza por el botón "Alérgenos" (≥ 44 px de alto, icono `sliders-horizontal`), con las pestañas a su lado.
- [ ] Al desplazar las pestañas, o al recorrer las categorías, el botón no se mueve y la pestaña activa queda a la vista. A 320 px de ancho la página no tiene scroll horizontal.
- [ ] El botón abre una hoja con "Ocultar platos con…", los 14 alérgenos en dos columnas (Gluten, Crustáceos, Huevos, Pescado…) con su icono, y los botones "Limpiar" y "Aplicar".
- [ ] A 375×667 los botones "Limpiar" y "Aplicar" se ven al abrir la hoja y siguen visibles al desplazar la lista. "Moluscos" se puede ver y pulsar entero por encima de ellos.
- [ ] Pulsar una opción la marca (`aria-pressed="true"`, estilo primario); volver a pulsarla la desmarca. La carta de debajo no cambia hasta pulsar "Aplicar".
- [ ] Tocar el fondo oscuro con la hoja abierta no la cierra y no cambia lo marcado.
- [ ] Marcar Gluten y Lácteos y cerrar con × no filtra la carta; al reabrir la hoja siguen marcados Gluten y Lácteos.
- [ ] "Limpiar" desmarca todo sin cerrar la hoja ni cambiar la carta.
- [ ] Con Gluten y Lácteos aplicados:
  - Entrantes muestra "2 platos" (Papas arrugadas y Lapas).
  - Principales muestra los 4 platos, con Ropa vieja agotada.
  - Bebidas muestra solo la copa de vino.
  - Postres no tiene pestaña ni sección.
- [ ] Con ese filtro, la portada con foto se sustituye por la cabecera compacta, aparece el banner "Filtro activo: Gluten, Lácteos · Quitar" y el botón dice "Alérgenos · 2".
- [ ] En `/en/tasca-malpais` con el mismo filtro, el banner dice "Active filter: Gluten, Milk · Remove" (con los nombres de `messages/en.json`).
- [ ] Pulsar "Quitar" en el banner vuelve la carta completa con la portada grande, el botón sin contador y la página arriba del todo.
- [ ] Aplicar un filtro con la página desplazada deja la página arriba del todo.
- [ ] Aplicar con nada marcado deja la carta sin filtro.
- [ ] Con una carta en `localStorage` donde todos los platos tienen gluten, aplicar Gluten muestra la pantalla P6: ilustración, "Ningún plato coincide con tu filtro", texto de ayuda, botón "Quitar filtro", barra sin pestañas y el pie completo. "Quitar filtro" restaura la carta.
- [ ] Recargar con un filtro activo lo mantiene. Cambiar a EN lo mantiene. Cerrar la pestaña y abrir la carta en una nueva la muestra sin filtro.
- [ ] Un valor corrupto en `sessionStorage` (por ejemplo, `"hola"`) no rompe la carta, que aparece sin filtro.
- [ ] Al abrir la hoja, el foco va al ×. Al cerrarla, vuelve al botón "Alérgenos".
- [ ] Esc, × y arrastrar el asa cierran la hoja sin aplicar.
- [ ] Con la hoja abierta, Atrás la cierra sin salir de la carta y la URL no cambia en ningún momento.
- [ ] Después de abrir y cerrar el filtro, abrir el detalle de un plato y pulsar Atrás cierra solo el detalle.
- [ ] Después de aplicar, Atrás no reabre la hoja.
- [ ] La hoja del detalle se sigue cerrando al tocar el fondo.
- [ ] El detalle de un plato se abre igual con filtro activo.
- [ ] No hay colores hexadecimales ni tamaños de fuente sueltos en `app/` y `components/`. Ningún archivo de `app/` ni `components/` importa `local-repository.ts`.
- [ ] A 390×844 se corresponde con Figma, salvo la barra, que va en una sola fila:
  - La hoja abierta se corresponde con P4 `8:5812`.
  - La carta con Gluten y Lácteos se corresponde con P5 `8:6121`.
  - La pantalla sin resultados se corresponde con P6 `8:6289`, salvo que no tiene pestañas y lleva el pie completo.

## Decisions

- **Sí:** borrador + "Aplicar", como sugiere Figma. **No:** filtrar al instante, que deja sin sentido el botón "Aplicar".
- **Sí:** "Limpiar" y "Aplicar" fijos al pie de la hoja. Es una decisión del usuario: en pantallas pequeñas no hay que bajar hasta el final para aplicar. **No:** fijos arriba, más lejos del pulgar y más lejos de Figma. **No:** aplicar al instante, porque la hoja tapa la carta y elimina el borrador.
- **Sí:** barra en una sola fila, con el botón "Alérgenos" fijo delante de las pestañas. Es una decisión del usuario al verlo en pantalla. **No:** las dos filas de Figma, que dejaban el botón suelto y ocupaban 120 px. **No:** el botón dentro del scroll de pestañas, que se perdía de vista al centrar la categoría activa. **No:** solo el icono, que se entiende peor.
- **Sí:** tocar el fondo no cierra esta hoja. Es una decisión del usuario: un toque por error no debe costar la selección. **No:** el comportamiento por defecto de la spec 03.
- **Sí:** ×, Esc, arrastre y Atrás cierran, pero conservan el borrador mientras dure la carga. Así ningún cierre accidental pierde trabajo. **No:** descartar el borrador al cerrar.
- **Sí:** `sessionStorage`. El filtro dura la visita y no se lo hereda otra persona que escanee el QR en el mismo móvil otro día. **No:** `localStorage`, por los filtros olvidados. **No:** la URL, por otro parámetro más que sincronizar.
- **Sí:** entrada de historial sin parámetro, para que Atrás cierre la hoja como en el detalle. **No:** `?filtro`, que no aporta nada que se quiera enlazar.
- **Sí:** cabecera compacta solo con filtro activo, como P5, para que el banner quede a la vista. **No:** cabecera compacta al hacer scroll, que sería otra feature.
- **Sí:** ocultar las categorías vacías, la regla de la spec 02. En P6 no se muestran pestañas, porque no llevan a ninguna sección. **No:** las 4 pestañas de Figma P6, que es incoherente con P5.
- **Sí:** el pie completo en P6. Quien no encuentra nada puede querer escribir por WhatsApp. **No:** el pie reducido de Figma.
- **Sí:** volver arriba al aplicar o quitar, porque la cabecera cambia de alto. **No:** conservar `scrollY`, que dejaría al lector en mitad de otra sección.
- **Sí:** aceptar el salto al recargar con filtro: el primer render es el del servidor y el filtro se aplica tras montar, como `useMenu`. **No:** ocultar la carta hasta leer `sessionStorage`, que perdería el prerender.
- **Sí:** semántica de exclusión ("Ocultar platos con…") y los platos sin alérgenos siempre visibles. **No:** filtros positivos.
- **Sí:** los platos agotados siguen la misma regla que los demás. **No:** tratarlos de forma especial.

## Risks

| Riesgo | Mitigación |
|---|---|
| La spec 03 no está en `master` (solo en `origin/spec-03-carta-detalle`) | Integrarla antes de `/spec-impl 04-carta-filtro-alergenos`. La rama `spec-04-…` sale de un `master` que ya la contiene. |
| Dos hojas manejan el historial (`dishSheet` y `filterSheet`) | Solo una puede estar abierta a la vez (las dos son modales). Cada una solo hace `back()` sobre su propia marca. Hay un criterio que lo comprueba. |
| Recargar con la hoja abierta deja una entrada marcada `filterSheet` sin hoja | Al recargar, la hoja empieza cerrada. Un Atrás extra se queda en la misma carta, sin salir de la web. |
| La pantalla P6 no se alcanza con el seed (Papas arrugadas y Ropa vieja no tienen alérgenos) | El criterio se verifica con una carta modificada en `localStorage`. |
| Que un filtro dé seguridad falsa a una persona alérgica | El pie mantiene "Si tienes alguna alergia, consulta al personal" en todas las pantallas, también en P6. |
| El copy en inglés no viene de Figma | Se marca para revisión al aprobar. |

## What is **not** in this spec

- Filtros positivos, vegetariano o vegano, y búsqueda.
- Filtro guardado entre visitas o en la URL.
- Resaltar alérgenos coincidentes en el detalle o en la tarjeta.
- Cabecera compacta al hacer scroll.
- Admin, pedidos, tests automáticos y modo oscuro.

Cada uno de esos puntos, si se hace, va en su propia spec.
