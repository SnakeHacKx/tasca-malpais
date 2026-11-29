# SPEC 01 — Fundamentos: tokens, fuentes, i18n, rutas y capa de datos

> **Status:** Implemented
> **Depends on:** ninguna
> **Date:** 2026-11-23
> **Objective:** Dejar listos los cimientos de la plataforma (tokens de Figma en Tailwind, fuentes, i18n `es`/`en`, rutas `/[locale]/[restaurant]`, tipos, `MenuRepository` con seed de Tasca Malpaís y catálogo de 14 alérgenos) para que las specs 02 en adelante solo construyan pantallas.

## Por qué existe esta spec

Todas las pantallas de las specs 02–06 comparten tokens, fuentes, rutas y datos. Si cada spec los define por su cuenta, se duplican y divergen. Esta spec los fija una vez y no construye ninguna pantalla: la única página es una ruta de comprobación que lee el restaurante desde el repositorio.

Figma cubierto: design-system `15:5` (lámina `15:6`, maestros `15:4057`, iconos de alérgenos `15:4058`) y, solo como fuente del contenido del seed, la carta P1 `8:5104`, P2 `8:5362`, P3 `8:5536`, P4 `8:5812`.

## Scope

**In:**

- Tokens de color y tipografía del design system como variables del tema de Tailwind v4 (`@theme` en `app/globals.css`), sin valores sueltos.
- Fuentes Baskervville e Inter con `next/font/google`.
- i18n con `next-intl`: locales `es` (por defecto) y `en`, prefijo siempre visible, `messages/{es,en}.json` con los nombres de los 14 alérgenos.
- Rutas `app/[locale]/[restaurant]/`: la ruta valida locale y slug, y devuelve 404 si alguno no existe.
- Tipos `Restaurant`, `Category`, `Dish`, `AllergenId`, `LocalizedText` en `lib/data/types.ts`.
- Interfaz `MenuRepository` asíncrona con lectura y escritura, e implementación `LocalMenuRepository` (seed + localStorage) en `lib/data/local-repository.ts`.
- Seed de Tasca Malpaís (4 categorías, 12 platos, datos del restaurante) copiado de Figma, con fotos exportadas a `public/seed/tasca-malpais/`.
- Catálogo de 14 alérgenos (`lib/data/allergens.ts`) con ids estables e iconos SVG exportados de los maestros de Figma a `public/icons/allergens/`.
- Pintado inicial en servidor desde el seed y aplicación de los cambios de localStorage en cliente.

**Out of scope (para otras specs):**

- Cualquier pantalla o componente de UI de la carta (cabecera, pestañas, tarjeta de plato, selector de idioma): spec 02.
- Hoja de detalle del plato, filtro de alérgenos y pantalla sin resultados: spec 03. El renderizado final de los iconos de alérgenos (color por estado) se decide ahí.
- Login, layout del panel y CRUD real: specs 04–06. Aquí solo existen los métodos de escritura del repositorio, sin ninguna pantalla que los use.
- Iconos de interfaz (`15:4059`) y el sello de la tasca (`mountain`): se exportan en la primera spec que los usa.
- Cálculo de "Abierto hoy" y texto de conteo ("4 platos" / "2 bebidas"): spec 02.
- Runner de tests: se añadirá en la primera spec que lo necesite (probablemente la 05).
- Supabase, pedidos y auth real (fase 2).
- Modo oscuro: el diseño solo existe en claro.

## Data model

```ts
// lib/data/types.ts
export type Locale = "es" | "en";
export type LocalizedText = { es: string; en: string };

export type AllergenId =
  | "gluten" | "crustaceans" | "eggs" | "fish" | "peanuts" | "soy" | "milk"
  | "tree-nuts" | "celery" | "mustard" | "sesame" | "sulphites" | "lupin" | "molluscs";

export type DayOfWeek = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";
export type TimeRange = { open: string; close: string }; // "HH:mm", 24 h

export interface Restaurant {
  id: string;                  // "tasca-malpais"
  slug: string;                // igual al id en fase 1
  name: string;                // "Tasca Malpaís"
  type: LocalizedText;         // "Tasca" (eyebrow de la cabecera)
  monogram: string;            // "TM"
  coverImage: string;          // "/seed/tasca-malpais/cover.png"
  address: string;
  timezone: string;            // "Atlantic/Canary"
  openingHours: Record<DayOfWeek, TimeRange[]>; // [] = cerrado
  taxNote: LocalizedText;      // "Precios con IGIC incluido"
  whatsapp: string;            // enlace wa.me
  reviewUrl: string;           // enlace de reseña de Google
}

export interface Category {
  id: string;                  // "entrantes"
  restaurantId: string;
  name: LocalizedText;
  order: number;               // 0-based, define el orden de las pestañas
}

export interface Dish {
  id: string;                  // "papas-arrugadas"
  restaurantId: string;
  categoryId: string;
  name: LocalizedText;
  description: LocalizedText;
  priceCents: number;          // 650 = 6,50 €
  image: string;               // "/seed/tasca-malpais/papas-arrugadas.png"
  allergens: AllergenId[];     // ids estables, orden del catálogo
  recommended: boolean;        // etiqueta "Recomendado"
  available: boolean;          // false = etiqueta "Agotado", plato atenuado
  order: number;               // orden dentro de su categoría
}

export interface MenuSnapshot {
  restaurant: Restaurant;
  categories: Category[];
  dishes: Dish[];
}
```

```ts
// lib/data/menu-repository.ts
export interface MenuRepository {
  getMenu(slug: string): Promise<MenuSnapshot | null>;   // null si el slug no existe
  saveRestaurant(restaurant: Restaurant): Promise<void>;
  saveCategory(category: Category): Promise<void>;       // crea o actualiza por id
  deleteCategory(restaurantId: string, id: string): Promise<void>;
  saveDish(dish: Dish): Promise<void>;                   // crea o actualiza por id
  deleteDish(restaurantId: string, id: string): Promise<void>;
}
```

Convenciones:

- Precios en céntimos enteros; el formato `6,50 €` es cosa de la UI.
- Todo el contenido visible del plato lleva `{ es, en }`; los textos de UI van en `messages/{es,en}.json`.
- `getMenu` devuelve la carta entera de un restaurante (cabe de sobra: 12 platos) y la UI filtra por categoría o alérgeno en memoria.
- Persistencia: clave `tasca:v1:menu:{slug}` en localStorage con `{ "version": 1, "snapshot": MenuSnapshot }`. Si falta, no se puede parsear o la versión no coincide, se usa el seed. La primera escritura la crea.
- Sin localStorage disponible (modo privado, servidor): se lee el seed y las escrituras viven en memoria.

### Catálogo de alérgenos

`lib/data/allergens.ts` exporta `ALLERGENS: readonly { id: AllergenId; icon: string }[]` en este orden (el del filtro P4 `8:5812`, en dos columnas): `gluten`, `crustaceans`, `eggs`, `fish`, `peanuts`, `soy`, `milk`, `tree-nuts`, `celery`, `mustard`, `sesame`, `sulphites`, `lupin`, `molluscs`. Iconos: `public/icons/allergens/{id}.svg`, exportados de los símbolos `Alérgeno/*` de `15:4058`. Nombres traducidos: `messages/{es,en}.json` bajo `allergens.{id}`.

| id | es (Figma) | símbolo Figma |
|---|---|---|
| `gluten` | Gluten | `15:3807` |
| `crustaceans` | Crustáceos | `15:3809` |
| `eggs` | Huevos | `15:3811` |
| `fish` | Pescado | `15:3813` |
| `peanuts` | Cacahuetes | `15:3815` |
| `soy` | Soja | `15:3817` |
| `milk` | Lácteos | `15:3819` |
| `tree-nuts` | Frutos de cáscara | `15:3821` |
| `celery` | Apio | `15:3823` |
| `mustard` | Mostaza | `15:3825` |
| `sesame` | Sésamo | `15:3827` |
| `sulphites` | Sulfitos | `15:3829` |
| `lupin` | Altramuces | `15:3831` |
| `molluscs` | Moluscos | `15:3833` |

### Seed de Tasca Malpaís

Archivos: `lib/data/seed/tasca-malpais.json` (un `MenuSnapshot`) y `lib/data/seed/index.ts` (mapa `slug → snapshot`, para añadir restaurantes sin tocar el repositorio). Los textos `es` (nombre, descripción) se copian literalmente de P1 `8:5104`; el `en` se redacta al implementar y lo revisa el usuario.

Categorías (orden): `entrantes` Entrantes, `principales` Principales, `postres` Postres, `bebidas` Bebidas.

| id | categoría | es (nombre) | precio | recomendado | disponible | alérgenos |
|---|---|---|---|---|---|---|
| `papas-arrugadas` | entrantes | Papas arrugadas con mojo rojo y verde | 650 | no | sí | — |
| `queso-asado` | entrantes | Queso asado con mojo y miel de palma | 900 | sí | sí | `milk` |
| `lapas-a-la-plancha` | entrantes | Lapas a la plancha con mojo verde | 1300 | no | sí | `molluscs` |
| `gofio-escaldado` | entrantes | Gofio escaldado | 600 | no | sí | `gluten`, `fish` |
| `vieja-sancochada` | principales | Vieja sancochada con papas | 1750 | sí | sí | `fish` |
| `carne-de-cabra-compuesta` | principales | Carne de cabra compuesta | 1350 | no | sí | `sulphites` |
| `ropa-vieja` | principales | Ropa vieja | 1200 | no | **no** | — |
| `cherne-a-la-plancha` | principales | Cherne a la plancha | 1900 | no | sí | `fish` |
| `bienmesabe` | postres | Bienmesabe | 550 | no | sí | `tree-nuts`, `eggs`, `milk` |
| `quesillo` | postres | Quesillo | 500 | no | sí | `eggs`, `milk` |
| `barraquito` | bebidas | Barraquito | 280 | no | sí | `milk` |
| `copa-vino-tacoronte-acentejo` | bebidas | Copa de vino D.O. Tacoronte-Acentejo | 350 | no | sí | `sulphites` |

Los alérgenos de Figma solo están nombrados en `queso-asado` (`milk`), `barraquito` (`milk`) y en `bienmesabe` (P3 `8:5536`: frutos de cáscara, huevos, lácteos); el resto de iconos de las tarjetas no se exportan con nombre. Los demás valores se deducen del plato y de la coherencia con P5 `8:6121` (con Gluten y Lácteos ocultos, Entrantes pasa de 4 a 2 platos y Postres desaparece); **el usuario debe revisarlos al aprobar la spec**.

Restaurante: `name` "Tasca Malpaís", `type` "Tasca" / "Tavern"*, `monogram` "TM", `address` "Calle Ficticia 12, Puerto de la Cruz", `timezone` "Atlantic/Canary", `taxNote` "Precios con IGIC incluido", horario de 12:30 a 23:00 los 7 días (Figma solo muestra "Abierto hoy · 12:30 a 23:00"). `whatsapp` y `reviewUrl` son valores de demostración (Figma solo trae las etiquetas de los botones) y los edita el panel en la spec 06. *Traducción pendiente de revisar.

Imágenes: `public/seed/tasca-malpais/cover.png` (portada "Papas y mojos en la mesa", `8:5107`) y una por plato con el id del plato (`{id}.png`), descargadas con `curl -L` desde los assets de `get_design_context`. Las URLs de Figma caducan a los 7 días y no se referencian en código.

## Implementation plan

1. **Tokens y fuentes.** En `app/globals.css`, sustituir los colores y fuentes de create-next-app por `@theme` con los 11 colores de CLAUDE.md (`--color-primary`, `secondary`, `accent`, `bg`, `surface`, `text`, `text-secondary`, `muted`, `border`, `success`, `error`) y los 7 estilos de texto (`--text-display` 28/34, `--text-h1` 22/28, `--text-h2` 17/24 peso 600, `--text-price` 16/22 peso 600, `--text-body` 15/22, `--text-small` 13/18 peso 500, `--text-caption` 12/16). Cargar Baskervville e Inter con `next/font/google` en el layout, `--font-sans` = Inter y `--font-display` = Baskervville. Quitar el modo oscuro y la fuente Geist. Verificación: `corepack pnpm dev` muestra la página con fondo `bg` y texto `text`.
2. **Tipos y catálogo de alérgenos.** Crear `lib/data/types.ts` y `lib/data/allergens.ts` con los 14 ids. Exportar los 14 SVG de `15:4058` a `public/icons/allergens/`. Verificación: `corepack pnpm lint` y `corepack pnpm build` en verde; los 14 archivos existen y no están vacíos.
3. **Seed.** Descargar las 13 imágenes a `public/seed/tasca-malpais/`, crear `lib/data/seed/tasca-malpais.json` e `index.ts`, con `es` copiado de P1 y `en` redactado. Verificación: el JSON cumple los tipos (importarlo tipado en `index.ts`) y `build` pasa.
4. **Repositorio.** Crear `lib/data/menu-repository.ts` (interfaz), `lib/data/local-repository.ts` (seed + localStorage con clave `tasca:v1:menu:{slug}`, fallback en memoria) y `lib/data/index.ts` con `getMenuRepository()`, que es lo único que importa la UI. Añadir `lib/data/use-menu.ts`: hook cliente que parte del snapshot recibido del servidor y, tras montar, lo sustituye por el de localStorage si existe. Verificación: `build` pasa; se probará en el paso 6.
5. **i18n.** Crear `i18n/routing.ts` (`locales: ["es","en"]`, `defaultLocale: "es"`, `localePrefix: "always"`, `localeDetection: false`), `i18n/request.ts`, `proxy.ts` con el middleware de next-intl, `messages/{es,en}.json` con `allergens.*` y plugin `createNextIntlPlugin` en `next.config.ts`. Verificación: `build` pasa.
6. **Rutas y comprobación.** Mover el layout raíz a `app/[locale]/layout.tsx` (`<html lang={locale}>`, `NextIntlClientProvider`, fuentes), crear `app/[locale]/page.tsx` (redirige a `/{locale}/tasca-malpais`) y `app/[locale]/[restaurant]/page.tsx`, que lee el menú del repositorio y muestra provisionalmente el nombre en `font-display`, el número de categorías y de platos, y los nombres de los 14 alérgenos traducidos. Llamar a `notFound()` si el locale o el slug no existen. Borrar `app/page.tsx` y `app/layout.tsx` de create-next-app. Verificación: los criterios de aceptación.

## Acceptance criteria

- [ ] `corepack pnpm lint` y `corepack pnpm build` terminan sin errores ni warnings nuevos.
- [ ] `/` redirige a `/es` y este a `/es/tasca-malpais`, aunque el navegador tenga `Accept-Language: en`.
- [ ] `/es/tasca-malpais` y `/en/tasca-malpais` responden 200; `/es/no-existe` muestra la página de no encontrado con `<meta name="robots" content="noindex">`; `/fr/tasca-malpais` termina en la página de no encontrado.
- [ ] La página de comprobación muestra "Tasca Malpaís" en Baskervville, el resto en Inter, sobre fondo `#faf6f0`, y el HTML inicial (ver código fuente) ya contiene el nombre.
- [ ] La página muestra 4 categorías, 12 platos y los 14 nombres de alérgenos, en español en `/es/...` y en inglés en `/en/...`.
- [ ] No hay ningún color hexadecimal ni tamaño de fuente suelto fuera de `@theme` en `app/` y `lib/`.
- [ ] Con `localStorage["tasca:v1:menu:tasca-malpais"]` establecido a un snapshot válido con otro nombre, tras recargar la página muestra ese nombre; sin la clave, vuelve a mostrar el del seed.
- [ ] Con esa clave a un JSON roto o a `"version": 2`, la página muestra el seed y la consola no lanza errores.
- [ ] Existen los 14 archivos `public/icons/allergens/*.svg` y las 13 imágenes de `public/seed/tasca-malpais/`, ninguno vacío.
- [ ] Ningún archivo bajo `app/` ni `components/` importa `local-repository.ts` ni lee `localStorage`; solo importan `lib/data/index.ts`.
- [ ] El código no contiene ninguna URL `figma.com/api/mcp/asset`.

## Decisions

- **Sí:** `MenuRepository` asíncrono con lectura y escritura desde ya. Supabase entra después cambiando solo la implementación, y el admin (specs 05–06) no obliga a tocar la interfaz.
- **No:** interfaz síncrona. Es más simple con localStorage pero rompe la promesa de la fase 2.
- **Sí:** `getMenu(slug)` devuelve la carta entera. Son decenas de platos como mucho y simplifica el filtrado en cliente; una API granular (`listDishes` con filtros) queda para cuando haya Supabase.
- **Sí:** seed en servidor y cambios de localStorage en cliente. El primer HTML sale completo (QR, rapidez, SEO) y no hay destello de carga; el coste es un posible cambio tras hidratar si el panel editó la carta.
- **No:** renderizar todo en cliente. Más simple, pero sin HTML inicial ni lectura desde servidor.
- **Sí:** clave versionada `tasca:v1:menu:{slug}` con snapshot completo. Permite migrar el esquema y descartar datos incompatibles sin romper la carta.
- **Sí:** precios en céntimos enteros, evita errores de coma flotante.
- **Sí:** `recommended` y `available` como dos booleanos. Un plato puede ser recomendado y agotado a la vez y el admin los edita con dos interruptores; el enum único `status` no lo permite.
- **Sí:** horario semanal estructurado con zona horaria, para calcular "abierto ahora" y poder editarlo en el panel (A8). **No:** texto libre `{ es, en }`.
- **Sí:** `localePrefix: "always"` y `localeDetection: false`. Es lo más predecible para URLs de QR y para varios restaurantes. **No:** prefijo solo para `en` ni detección por navegador.
- **Sí:** aceptar el "soft 404" (página de no encontrado con `noindex` y estado HTTP 200) para locale o slug inexistentes. Con `cacheComponents` activado, `notFound()` dentro de la página corre después de enviar el shell y no puede cambiar el estado. **No:** validar locale y slug en `proxy.ts` para devolver 404 real (obligaría al proxy a conocer los slugs y, en la fase 2, a consultar Supabase en cada petición). **No:** desactivar `cacheComponents`, que viene del scaffold. Para que el build pase, las rutas llevan `generateStaticParams` (locales y slugs del seed vía `listRestaurantSlugs()` en `lib/data/index.ts`).
- **Sí:** seed copiado de Figma, para que la carta de la spec 02 se vea como el diseño. **No:** seed inventado.
- **Sí:** iconos de alérgenos exportados de los maestros `15:4058`. Las instancias de P1–P4 salen como `missing` en `get_design_context`, así que la fuente son los símbolos maestros.
- **Sí:** fuentes y pesos tal como salen en Figma: Baskervville SemiBold (600) en Display y H1. CLAUDE.md dice "Bold"; se actualiza CLAUDE.md al aprobar esta spec si el usuario confirma el 600.
- **No:** modo oscuro. El diseño solo tiene tema claro y el CSS inicial lo traía de create-next-app.
- **No:** runner de tests en esta spec. La lógica de localStorage se comprueba a mano con los criterios de aceptación; se añade Vitest en la primera spec con CRUD.
- **Sí:** componentes, iconos de interfaz y sello se crean en la spec que los usa por primera vez.

## Risks

| Riesgo | Mitigación |
|---|---|
| Next 16 renombra `middleware` a `proxy`; la integración de `next-intl` puede esperar el nombre antiguo | Comprobar la documentación de `next-intl` y de Next 16 en el paso 5. Si no es compatible, usar el nombre soportado y anotarlo aquí. |
| Cambio visible tras hidratar cuando localStorage difiere del seed | El hook parte del snapshot del servidor y solo actualiza después de montar, sin diferencias de hidratación. Se acepta el cambio de contenido. |
| Los alérgenos deducidos del seed no son los del restaurante | Se marcan como deducidos y el usuario los revisa al aprobar; el panel los edita después. |
| Las URLs de assets de Figma caducan a los 7 días | Descargar todos los assets en el paso 3 y no dejar referencias remotas (criterio de aceptación). |
| Baskervville en Google Fonts puede no tener el peso 600 | Comprobar los pesos disponibles en el paso 1; si falta, usar el más cercano y anotarlo en Decisions. |
| localStorage bloqueado o lleno | Fallback en memoria; la carta sigue funcionando sin persistir. |

## What is **not** in this spec

- Ninguna pantalla de la carta ni del panel (specs 02–06).
- Filtro de alérgenos, detalle del plato y su renderizado final de iconos (spec 03).
- Login, CRUD de platos o categorías, edición del restaurante y QR (specs 04–06).
- "Abierto hoy" calculado y textos de conteo (spec 02).
- Tests automáticos, Supabase, pedidos y modo oscuro.

Cada uno de esos puntos, si se hace, va en su propia spec.
