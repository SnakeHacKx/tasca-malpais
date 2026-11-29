# SPEC 02 — Carta pública: portada, categorías y platos

> **Status:** Implemented
> **Depends on:** SPEC 01
> **Date:** 2026-11-23
> **Objective:** Construir la carta pública móvil de `/[locale]/[restaurant]` (portada con horario y selector de idioma, pestañas de categoría fijas con scroll-spy, secciones de platos y pie de contacto) leyendo todo a través de `MenuRepository`.

## Por qué existe esta spec

Es la primera pantalla real y la que se enseña al cliente: con ella la demo ya se entiende. Sustituye la página de comprobación de la spec 01 (`menu-check.tsx`). Todo lo interactivo de las hojas inferiores (detalle del plato y filtro de alérgenos) queda para la spec 03.

Figma cubierto: P1 `8:5104` (contenido `8:5105`) y P2 `8:5362`. Componentes maestros (`15:4057`): Tarjeta de plato `15:3876` (estados Recomendado `15:3877`, Normal `15:3890`, Agotado `15:3903`), Pestaña de categoría `15:3916`, Selector de idioma `15:3921`, Botón `15:3932`, iconos de interfaz `15:4059`.

## Scope

**In:**

- Portada: foto del restaurante con degradado, sello (montaña + monograma), eyebrow, nombre y línea de horario.
- Selector de idioma ES / EN sobre la portada; cambia de `/es/...` a `/en/...` conservando el restaurante.
- Línea de horario con tres estados calculados en cliente en la zona horaria del restaurante.
- Barra fija de pestañas de categoría con scroll horizontal, scroll-spy (la pestaña activa sigue al scroll) y desplazamiento suave al pulsar una pestaña.
- Una sección por categoría con título en `font-display`, contador (`4 platos`, `2 bebidas`) y tarjetas de plato.
- Tarjeta de plato con los tres estados de Figma: normal, recomendado (etiqueta verde) y agotado (atenuada al 50 % con etiqueta "Agotado"); foto, nombre, descripción, precio y hasta 3 iconos de alérgeno con "+N" si hay más.
- Pie: aviso de impuestos, aviso de alergias, dirección con icono, botón de WhatsApp y botón de reseña de Google.
- Categorías sin platos ocultas (sin pestaña ni sección) y mensaje de carta vacía si no queda ningún plato.
- Datos y textos: `itemLabel` opcional en `Category`, funciones `getOpenStatus` y `formatPrice`, textos `menu.*` en `messages/{es,en}.json`, `i18n/navigation.ts`.
- Dependencia nueva `lucide-react` para los iconos de interfaz.

**Out of scope (para otras specs):**

- Hoja de detalle del plato (P3 `8:5536`): spec 03. Las tarjetas de la 02 no son clicables.
- Botón "Filtrar alérgenos", hoja del filtro, banner de filtro activo, cabecera compacta con filtro y pantalla sin resultados (P4–P6): spec 03. Mientras tanto la barra fija solo lleva las pestañas (68 px en lugar de los 120 px de Figma).
- Panel de administración y edición de cualquier dato (specs 04–06).
- Runner de tests: la lógica de horario se comprueba a mano.
- Pedidos, carrito y Supabase (fase 2).
- Modo oscuro.

## Data model

Cambia el tipo `Category` de la spec 01 (campo opcional, no requiere subir la versión del almacenamiento):

```ts
// lib/data/types.ts
export type PluralText = { one: string; other: string };

export interface Category {
  id: string;
  restaurantId: string;
  name: LocalizedText;
  order: number;
  /** Sustantivo del contador. Si falta, la UI usa `menu.items` ("plato/platos"). */
  itemLabel?: { es: PluralText; en: PluralText };
}
```

En `lib/data/seed/tasca-malpais.json`, la categoría `bebidas` gana `itemLabel: { es: { one: "bebida", other: "bebidas" }, en: { one: "drink", other: "drinks" } }`.

Nueva función pura de horario, sin dependencias de React:

```ts
// lib/hours.ts
export type OpenStatus =
  | { state: "open"; range: TimeRange }        // ahora dentro de una franja
  | { state: "opens-later"; opensAt: string }  // hoy aún no ha abierto o hay otra franja más tarde
  | { state: "closed-today" };                 // hoy sin franjas, o ya cerró

export function getOpenStatus(
  openingHours: Restaurant["openingHours"],
  timezone: string,
  now: Date,
): OpenStatus;
```

Reglas de `getOpenStatus`:

- El día y la hora se calculan en `timezone` con `Intl.DateTimeFormat` (no con la hora del navegador).
- Una franja es `[open, close)`: a las 23:00 en punto ya está cerrado.
- Se asume `close > open` dentro del mismo día; las franjas que cruzan la medianoche no están soportadas.
- Con varias franjas el mismo día: dentro de una → `open` con esa franja; antes de una posterior → `opens-later` con la hora de apertura más cercana; después de la última → `closed-today`.

```ts
// lib/format.ts
export function formatPrice(priceCents: number, locale: Locale): string;
// es → "6,50 €"; en → "€6.50". Moneda fija EUR (Canarias).
```

Textos nuevos (namespace `menu` en `messages/es.json` y `messages/en.json`):

| clave | es | en |
|---|---|---|
| `hours.open` | Abierto hoy · {open} a {close} | Open today · {open} to {close} |
| `hours.opensLater` | Cerrado ahora · abre a las {time} | Closed now · opens at {time} |
| `hours.closedToday` | Cerrado hoy | Closed today |
| `items.one` / `items.other` | plato / platos | dish / dishes |
| `count` | {count} {label} | {count} {label} |
| `recommended` / `soldOut` | Recomendado / Agotado | Recommended / Sold out |
| `allergenMore` | y {count} alérgenos más | and {count} more allergens |
| `footer.tax` | Precios con IGIC incluido (viene de `restaurant.taxNote`) | idem |
| `footer.allergyNotice` | Si tienes alguna alergia, consulta al personal | If you have any allergy, please ask our staff |
| `footer.whatsapp` | Escríbenos por WhatsApp | Message us on WhatsApp |
| `footer.review` | Déjanos tu reseña en Google | Leave us a review on Google |
| `empty` | La carta aún no tiene platos | The menu has no dishes yet |
| `language.label` | Idioma | Language |

El copy de `hours.opensLater`, `hours.closedToday`, `allergenMore`, `empty` y todo el `en` no está en Figma: lo redacta el implementador y lo revisa el usuario.

Convenciones:

- `useMenu(initial)` (spec 01) sigue siendo la fuente de datos de la vista: el primer HTML sale del seed y, tras montar, se aplican los cambios de localStorage.
- Iconos de interfaz con `lucide-react` (`Mountain`, `MapPin`, `MessageCircle`, `Star`); los iconos de alérgenos siguen siendo los SVG de `public/icons/allergens/` renderizados con `next/image`.
- La barra fija expone su altura en una variable CSS `--menu-bar-height` y las secciones usan `scroll-margin-top` con ella, para que la spec 03 pueda cambiarla sin tocar el scroll.

## Implementation plan

1. **Modelo y seed.** Añadir `PluralText` e `itemLabel?` en `lib/data/types.ts` y el `itemLabel` de `bebidas` en el seed. Verificación: `corepack pnpm build` pasa y `/es/tasca-malpais` sigue respondiendo.
2. **Utilidades puras.** Crear `lib/hours.ts` (`getOpenStatus`) y `lib/format.ts` (`formatPrice`). Verificación manual: un script desechable fuera del repo compilado con `tsc` cubre los casos de horario (dentro, antes de abrir, justo a las 23:00, después de cerrar, día sin franjas, zona `Atlantic/Canary` con una hora UTC distinta) y los dos formatos de precio.
3. **i18n y dependencia.** Instalar `lucide-react`, crear `i18n/navigation.ts` (`createNavigation(routing)`) y añadir el namespace `menu` a los dos `messages/*.json`. Verificación: `build` pasa.
4. **Tarjeta y secciones.** Crear `components/ui/badge.tsx`, `components/menu/dish-card.tsx` (tres estados, iconos de alérgeno con "+N", precio con `formatPrice`) y `components/menu/menu-section.tsx` (título, contador con `itemLabel`, tarjetas). Sustituir `menu-check.tsx` por `app/[locale]/[restaurant]/menu-view.tsx` (cliente, `useMenu`, categorías ordenadas, vacías ocultas, mensaje de carta vacía), borrar `menu-check.tsx` y el namespace `menuCheck`. Verificación: `/es/tasca-malpais` y `/en/tasca-malpais` muestran las 4 secciones con sus 12 platos.
5. **Portada.** Crear `components/menu/restaurant-hero.tsx` (foto con `next/image` y `priority`, degradado, sello con `Mountain` y monograma, eyebrow, nombre en `font-display text-display`), `components/menu/open-status.tsx` (cliente: calcula tras montar, se refresca cada 60 s, reserva la altura de la línea antes de montar) y `components/menu/language-switcher.tsx` (enlaces con `Link` de `i18n/navigation.ts`, opción activa con `aria-current`, 44 px). Verificación: la portada coincide con P1 y cambiar a EN lleva a `/en/tasca-malpais`.
6. **Pestañas fijas.** Crear `components/menu/category-tabs.tsx` (cliente): barra `sticky top-0` con scroll horizontal, chips de 44 px de alto, sombra cuando está pegada al borde, scroll-spy con `IntersectionObserver` (al final de la página queda activa la última), pulsar una pestaña desplaza suavemente a su sección y centra el chip activo, respetando `prefers-reduced-motion`. Definir `--menu-bar-height` y `scroll-margin-top` en las secciones. Verificación: se cumplen los criterios de pestañas.
7. **Pie.** Crear `components/ui/button-link.tsx` (primario y secundario según el maestro `15:3932`) y `components/menu/restaurant-footer.tsx` (avisos, dirección con `MapPin`, botones con `MessageCircle` y `Star` hacia `restaurant.whatsapp` y `restaurant.reviewUrl`, `target="_blank"` y `rel="noopener noreferrer"`). Verificación: los criterios del pie y la comparación final con P1 y P2 a 390×844.

## Acceptance criteria

- [ ] `corepack pnpm lint` y `corepack pnpm build` terminan sin errores ni warnings nuevos.
- [ ] `/es/tasca-malpais` muestra 4 secciones en el orden Entrantes, Principales, Postres, Bebidas, con 12 tarjetas y los contadores "4 platos", "4 platos", "2 platos" y "2 bebidas".
- [ ] `/en/tasca-malpais` muestra los contadores "4 dishes", "4 dishes", "2 dishes" y "2 drinks".
- [ ] El precio de "Papas arrugadas con mojo rojo y verde" se ve "6,50 €" en `/es` y "€6.50" en `/en`.
- [ ] "Queso asado con mojo y miel de palma" lleva la etiqueta "Recomendado" con fondo `secondary`; "Ropa vieja" aparece atenuada al 50 % con la etiqueta "Agotado".
- [ ] "Bienmesabe" muestra 3 iconos de alérgeno con su nombre traducido como texto alternativo; un plato con 4 alérgenos (editando localStorage) muestra 3 iconos y un chip "+1".
- [ ] La portada muestra la foto, el sello con el monograma "TM", "Tasca" y "Tasca Malpaís" en `font-display`; el HTML inicial ya contiene el nombre.
- [ ] Pulsar "EN" en el selector lleva a `/en/tasca-malpais`, con "EN" marcado como activo, y pulsar "ES" vuelve a `/es/tasca-malpais`.
- [ ] Con la hora del sistema entre las 12:30 y las 22:59 en Canarias la portada dice "Abierto hoy · 12:30 a 23:00"; antes de las 12:30, "Cerrado ahora · abre a las 12:30"; a partir de las 23:00, "Cerrado hoy".
- [ ] El HTML inicial no contiene el texto del estado de horario y la línea mantiene su altura, sin saltos de maquetación al aparecer.
- [ ] La barra de pestañas queda fija arriba al pasar la portada y no hay ningún botón "Filtrar alérgenos".
- [ ] Pulsar "Postres" desplaza suavemente hasta su sección, con el título visible justo bajo la barra, y su pestaña queda activa.
- [ ] Al desplazarse a mano cambia la pestaña activa, y al llegar al final de la página queda activa "Bebidas".
- [ ] Con un snapshot de localStorage donde una categoría no tiene platos, no hay ni pestaña ni sección de esa categoría; sin ningún plato aparece el mensaje de carta vacía.
- [ ] El pie muestra "Precios con IGIC incluido", el aviso de alergias, "Calle Ficticia 12, Puerto de la Cruz" y dos botones cuyos enlaces son `restaurant.whatsapp` y `restaurant.reviewUrl`, ambos con `target="_blank"` y `rel` con `noopener`.
- [ ] A 390 px de ancho no hay scroll horizontal de la página y todas las pestañas, opciones de idioma y botones miden al menos 44 px de alto.
- [ ] No hay colores hexadecimales ni tamaños de fuente sueltos en `app/` y `components/`.
- [ ] No existen `menu-check.tsx` ni el namespace `menuCheck`; ningún archivo de `app/` ni `components/` importa `local-repository.ts` ni lee `localStorage`.
- [ ] A 390×844, `/es/tasca-malpais` se corresponde con P1 `8:5104` y, tras desplazarse, con P2 `8:5362`, salvo la ausencia del botón de filtro.

## Decisions

- **Sí:** el detalle del plato (P3) va en la spec 03 con el filtro. Son dos hojas inferiores que comparten componente y mantienen la 02 enseñable por sí sola. **No:** incluirlo aquí. Al aprobar esta spec se corrige la hoja de ruta de CLAUDE.md (`02` = P1–P2, `03` = P3–P6).
- **Sí:** el botón "Filtrar alérgenos" no se renderiza hasta la 03, para no dejar un botón muerto en la demo. **No:** botón deshabilitado, que mantendría los 120 px de Figma pero parece un fallo.
- **Sí:** horario con tres estados, calculado en cliente. Con `cacheComponents` el prerender no puede fijar la hora actual; por eso el HTML inicial no lleva el estado. **No:** texto fijo "Abierto hoy" (miente fuera de horario) ni solo el rango de hoy.
- **Sí:** `itemLabel` opcional en `Category` para "platos"/"bebidas": vale para cualquier restaurante y lo podrá editar el panel. **No:** siempre "platos" (se aparta del diseño) ni claves por id de categoría en `messages` (atadas a un restaurante).
- **Sí:** 3 iconos de alérgeno y "+N" si hay más: en una carta no se debe ocultar información de alérgenos. El chip "+N" no está en Figma y habría que añadirlo al design system. **No:** cortar en 3 en silencio.
- **Sí:** las categorías vacías se ocultan; una carta pública no debe mostrar secciones rotas.
- **Sí:** `lucide-react` para los iconos de interfaz: los de Figma son de lucide, así que coinciden por nombre y heredan `currentColor`. Era la opción elegida por el usuario frente a una máscara CSS con los SVG exportados (opción recomendada por el asistente por no añadir dependencia). **No:** exportar los SVG de interfaz; los iconos de alérgenos siguen siendo archivos de `public/icons/allergens/`. El icono del botón de reseña no está nombrado en Figma (aparece como "Icono"): se asume `Star`, presente en los maestros.
- **Sí:** scroll-spy con `IntersectionObserver` y desplazamiento suave sin cambiar la URL (sin `#hash`). **No:** una categoría por pantalla; P1 y P5 muestran todas las secciones en un único scroll.
- **Sí:** el punto del horario es un elemento CSS de 4 px (color `accent` si está abierto, `muted` si no), no el SVG `8:5123` de Figma, para poder cambiar el color por estado.
- **Sí:** precio con `Intl.NumberFormat` y moneda fija EUR. **No:** campo de moneda en `Restaurant`; todo restaurante de la plataforma está en Canarias por ahora.
- **Sí:** la barra fija expone `--menu-bar-height` y el `scroll-margin-top` de las secciones depende de ella, para que la spec 03 añada la fila del filtro sin tocar el scroll.
- **No:** runner de tests en esta spec; la lógica de horario se comprueba a mano con un script desechable fuera del repo.

## Risks

| Riesgo | Mitigación |
|---|---|
| Un `IntersectionObserver` mal ajustado deja activa la pestaña equivocada, sobre todo con secciones cortas al final | Margen superior igual a `--menu-bar-height` y regla explícita: al llegar al final de la página, la última categoría visible es la activa. |
| Las franjas que cruzan la medianoche (cierre después de las 00:00) dan un estado incorrecto | El modelo exige `close > open` en el mismo día; se documenta en `lib/hours.ts` y se resolverá al editar horarios en el panel (spec 06). |
| La línea de horario aparece vacía hasta montar el cliente | Altura reservada de 16 px y sin texto en el HTML inicial, para no provocar saltos de maquetación. |
| Las fotos del seed son JPEG con extensión `.png` | `next/image` y los navegadores las leen por contenido; si diera problemas, renombrar a `.jpg` y actualizar el seed. |
| El copy en inglés y los textos de los estados nuevos no son del diseño | Marcados como pendientes de revisión; el usuario los aprueba al aprobar la spec. |
| El contador y el chip "+N" no están en el design system | Se construyen con los tokens existentes y se documentan para añadirlos a Figma. |

## What is **not** in this spec

- Hoja de detalle del plato y tarjetas clicables (spec 03).
- Filtro de alérgenos, su botón, banner de filtro activo, cabecera compacta y pantalla sin resultados (spec 03).
- Panel de administración y edición de datos (specs 04–06).
- Runner de tests automáticos, pedidos, Supabase y modo oscuro.

Cada uno de esos puntos, si se hace, va en su propia spec.
