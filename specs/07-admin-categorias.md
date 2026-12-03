# SPEC 07 — Panel: categorías

> **Status:** Implemented
> **Depends on:** SPEC 01, SPEC 02, SPEC 05, SPEC 06
> **Date:** 2026-12-02
> **Objective:** Quien gestiona el restaurante crea, renombra, reordena y borra las categorías de la carta desde el panel, y la carta pública lo refleja.

## Por qué existe esta spec

Es el tercer corte del panel. Con la spec 06 se mantienen los platos, pero las secciones de la carta siguen fijas en el seed. Con esta spec la carta se organiza entera desde el móvil.

La spec 07 prevista en CLAUDE.md cubría A6–A9. Se divide en tres para mantener cortes pequeños: esta (categorías, A6), la 08 (datos del restaurante, A7) y la 09 (QR, A8). Pedidos pasa a ser la 10. A9 ya quedó cubierta en la spec 05.

Cambia una cosa del repositorio: borrar una categoría ya no borra sus platos. Ahora falla si la categoría tiene platos.

Figma cubierto:

- **A6 `11:6579`:**
  - Cabecera `11:6580` con título `11:6581`.
  - Instrucción `11:6583`.
  - Lista `11:6584` con una tarjeta por categoría (`11:6585`): nombres `11:6586`, subir `11:6589`, bajar `11:6591` y editar `11:6593`.
  - Botón "Nueva categoría" `11:6625` y navegación `15:2397`.

Figma no tiene pantalla para crear, editar ni borrar una categoría. La hoja y los diálogos siguen el estilo de A3 (campos) y A5 (diálogo `11:6569`).

La pantalla se aparta de A6 en el orden: en lugar de las flechas, cada tarjeta lleva a la izquierda un asa de seis puntos para arrastrarla.

Maestros (`15:4057`): Botón `15:3932`, Campo de texto `15:3984`, Navegación inferior `15:4003` e iconos de interfaz `15:4059` (`plus`). El icono `pencil` (`11:6997`) solo aparece en la pantalla. El asa usa `grip-vertical` de lucide, que no está en Figma.

## Scope

**In:**

- **Pantalla Categorías (A6)** en `admin/categorias`, en lugar de "Disponible pronto":
  - Título "Categorías" e instrucción "Organiza las secciones de tu carta."
  - Una tarjeta por categoría, en el orden de la carta. Lleva el nombre en español y, debajo, el inglés. Si falta el inglés, la segunda línea no aparece.
  - Asa de arrastre, botón editar y "Nueva categoría" al final de la lista.
  - Sin categorías, la lista muestra "Aún no hay categorías." y el botón.
- **Reordenar:**
  - Se arrastra una tarjeta desde su asa de seis puntos, con el dedo o el ratón. El resto de la tarjeta permite desplazar la página.
  - Mientras se arrastra, la tarjeta se resalta y las demás le abren hueco. Cerca de los bordes, la página se desplaza sola.
  - Al soltar en otra posición se guarda al instante con `reorderCategories`, sin aviso de éxito.
  - Si falla, la lista vuelve al orden guardado y sale el aviso de error.
  - Esc cancela el arrastre sin guardar.
  - Con teclado: con el asa enfocada, las flechas ↑ y ↓ mueven la categoría una posición. El foco la sigue y el lector de pantalla anuncia la posición nueva.
- **Hoja de categoría:**
  - "Nueva categoría" y el lápiz abren una hoja inferior (`BottomSheet`) con título "Nueva categoría" o "Editar categoría".
  - Campos: nombre en español y nombre en inglés.
  - Botón "Guardar cambios". Al editar, también "Borrar categoría".
- **Validación:**
  - El nombre en español es obligatorio.
  - No puede repetir el de otra categoría. Se compara sin espacios en los extremos, sin mayúsculas y sin acentos.
  - El error sale bajo el campo al guardar y desaparece al editarlo.
  - Los textos se guardan sin espacios en los extremos.
- **Guardar:**
  - Crea o actualiza con `saveCategory`, cierra la hoja y muestra "Cambios guardados".
  - Una categoría nueva va al final.
  - Renombrar conserva el id, el orden, el `itemLabel` y los platos.
- **Borrar:**
  - Sin platos, "Borrar categoría" pregunta "¿Borrar {nombre}?". "Borrar" la elimina con `deleteCategory`, cierra la hoja y muestra "Categoría borrada".
  - Con platos, abre un aviso de un solo botón: "No se puede borrar {nombre}. Tiene N platos. Muévelos a otra categoría o bórralos antes."
- **Cambios sin guardar:** cerrar la hoja con cambios (×, Esc, arrastre o fondo) pregunta "¿Descartar los cambios?" con el diálogo de la spec 06. Sin cambios, o tras deshacerlos a mano, se cierra sin preguntar.
- **Hoja nueva en cada apertura:** parte de lo guardado y sin errores.
- **Sin espacio:** si un guardado no cabe, no se guarda nada y sale el aviso de la spec 06. La hoja sigue abierta con lo escrito.
- **Avisos:** al guardar o borrar desde la hoja, y al fallar cualquier cambio, flotan 3 segundos sobre la barra inferior, sin mover nada, y dejan pasar los toques, como en la spec 06.
- **Respaldo de idioma:** el nombre de la categoría usa `localizedText` en las pestañas y secciones de la carta, en la lista de platos y en el selector del formulario de plato.
- **Carta pública:** refleja el orden y los nombres nuevos al recargarla. Las categorías vacías siguen ocultas en la carta.
- **Textos** nuevos en `messages/{es,en}.json`.

**Out of scope (para otras specs):**

- Datos del restaurante (A7): spec 08. El botón "Cerrar sesión" se queda en Restaurante.
- QR (A8): spec 09.
- Pedidos: pasa a ser la spec 10.
- Editar el sustantivo del contador (`itemLabel`).
- Reordenar platos.
- Borrar una categoría junto con sus platos, o moverlos desde la hoja.
- Ocultar una categoría sin borrarla.
- Sincronización en vivo entre pestañas.
- Runner de tests: se verifica a mano.
- Modo oscuro y diseño de escritorio.

## Data model

No cambian los campos de `Category`. Cambia el repositorio:

```ts
// lib/data/menu-repository.ts
/** La categoría tiene platos: no se ha borrado nada. */
class CategoryNotEmptyError extends Error {}

interface MenuRepository {
  // …
  /** Falla con `CategoryNotEmptyError` si la categoría tiene platos. Ya no borra platos. */
  deleteCategory(restaurantId: string, id: string): Promise<void>;
  /**
   * Asigna `order` 0…n-1 en el orden de `orderedIds`, en una sola escritura.
   * Falla si `orderedIds` no contiene exactamente las categorías guardadas.
   */
  reorderCategories(restaurantId: string, orderedIds: string[]): Promise<void>;
}
```

Lógica nueva:

```ts
// lib/random-id.ts (sale de lib/dish-draft.ts)
/** `${prefix}-` más 8 caracteres hexadecimales de `crypto.getRandomValues`. */
function randomId(prefix: string): string;

// lib/category-draft.ts
interface CategoryDraft {
  nameEs: string;
  nameEn: string;
}
type CategoryNameError = "required" | "duplicate";
function emptyCategoryDraft(): CategoryDraft;
function draftFromCategory(category: Category): CategoryDraft;
/** `true` si guardar `a` o `b` daría la misma categoría. */
function isSameCategoryDraft(a: CategoryDraft, b: CategoryDraft): boolean;
/** Sin espacios en los extremos, en minúsculas y sin acentos. */
function normalizeCategoryName(name: string): string;
/** `null` si vale. `editingId` se excluye al buscar duplicados. */
function validateCategoryDraft(
  draft: CategoryDraft,
  categories: Category[],
  editingId?: string,
): CategoryNameError | null;
/** Categoría lista para guardar. `previous` falta en una nueva. */
function draftToCategory(draft: CategoryDraft, menu: MenuSnapshot, previous?: Category): Category;
/** Ids con `id` llevado a la posición `toIndex`, acotada a la lista. */
function moveCategory(orderedIds: string[], id: string, toIndex: number): string[];
```

Convenciones:

- Id de una categoría nueva: `randomId("category")`. El plato pasa a usar `randomId("dish")`, sin cambiar su formato.
- `order` de una categoría nueva: el mayor más 1, o 0 si no hay ninguna.
- Al editar, se conservan `id`, `order` e `itemLabel`.
- `LocalMenuRepository.reorderCategories` lanza `StorageFullError` si no cabe, igual que el resto de escrituras.
- Un `deleteCategory` sobre una categoría con platos (por ejemplo, desde otra pestaña) lanza `CategoryNotEmptyError` y no cambia nada.
- La lista no se pinta hasta que `useMenu` devuelve `ready`.

Archivos de UI:

```
app/[locale]/[restaurant]/admin/(panel)/categorias/page.tsx   lista en lugar de "Disponible pronto"
components/admin/{category-list,category-row,category-sheet}.tsx   (nuevos)
components/admin/use-drag-reorder.ts   (nuevo)
components/ui/confirm-dialog.tsx       variante de un solo botón
components/ui/bottom-sheet.tsx         puede quedarse abierta al pedir cerrarla
components/admin/panel-guard.tsx       aviso "Categoría borrada"
components/admin/coming-soon.tsx       sin "nav.categories"
components/admin/dish-list.tsx         nombre de categoría con respaldo
components/menu/menu-section.tsx       nombre de categoría con respaldo
app/[locale]/[restaurant]/menu-view.tsx   pestañas con respaldo
lib/data/{menu-repository,local-repository,index}.ts
lib/{random-id,category-draft}.ts      (nuevos)
lib/dish-draft.ts                      usa randomId
```

Textos nuevos:

| clave (`admin.`) | es | en |
|---|---|---|
| `categories.intro` | Organiza las secciones de tu carta. | Organise the sections of your menu. |
| `categories.empty` | Aún no hay categorías. | There are no categories yet. |
| `categories.new` | Nueva categoría | New category |
| `categories.move` | Mover {name} | Move {name} |
| `categories.moveHelp` | Arrastra, o usa las flechas arriba y abajo. | Drag, or use the up and down arrow keys. |
| `categories.moved` | {name}: posición {position} de {total} | {name}: position {position} of {total} |
| `categories.edit` | Editar {name} | Edit {name} |
| `categories.newTitle` | Nueva categoría | New category |
| `categories.editTitle` | Editar categoría | Edit category |
| `categories.nameEs` | Nombre en español | Name in Spanish |
| `categories.nameEn` | Nombre en inglés | Name in English |
| `categories.close` | Cerrar | Close |
| `categories.delete` | Borrar categoría | Delete category |
| `categories.errors.required` | Escribe el nombre en español | Enter the name in Spanish |
| `categories.errors.duplicate` | Ya existe una categoría con ese nombre | A category with that name already exists |
| `dialog.notEmptyTitle` | No se puede borrar {name} | {name} cannot be deleted |
| `dialog.notEmptyMessage` | Tiene {count, plural, one {# plato} other {# platos}}. Muévelos a otra categoría o bórralos antes. | It has {count, plural, one {# dish} other {# dishes}}. Move them to another category or delete them first. |
| `dialog.understood` | Entendido | Got it |
| `dishes.categoryDeleted` | Categoría borrada | Category deleted |

"Guardar cambios" reutiliza `form.save`. El borrado reutiliza `dialog.deleteTitle`, `deleteMessage`, `cancel` y `confirmDelete`. La pregunta de descartar reutiliza `dialog.discard*` y `keepEditing`.

`categories.intro` y `categories.new` vienen de Figma; el resto de textos y todo el `en`, no. Se revisan al aprobar. `dishes.categoryDeleted` vive en `admin.dishes` porque ahí leen los avisos de `PanelGuard`.

## Implementation plan

1. **Datos.**
   - Crear `randomId` y usarlo en `dish-draft`.
   - Crear `CategoryNotEmptyError` y `reorderCategories`, y quitar el borrado en cascada de `deleteCategory`.
   - Crear `lib/category-draft.ts`.
   - Aplicar `localizedText` a los nombres de categoría en la carta, la lista de platos y el selector del formulario de plato.
   - Verificación: `corepack pnpm build` pasa y la carta y el panel se ven igual.
2. **Lista y orden.**
   - Añadir los textos.
   - Crear `CategoryList` y `CategoryRow` en `admin/categorias`, con el aviso flotante sobre la barra inferior.
   - Arrastrar desde el asa, o usar las flechas del teclado, guarda al instante y vuelve atrás si falla. El lápiz y "Nueva categoría" aún no hacen nada.
   - Verificación: los criterios de la lista y del orden.
3. **Hoja de crear y editar.**
   - Crear `CategorySheet` con validación, duplicados, guardado y falta de espacio.
   - Conectar el lápiz y "Nueva categoría".
   - Verificación: crear y renombrar una categoría y verlo en la carta y en el formulario de plato.
4. **Borrado.**
   - Añadir a `ConfirmDialog` la variante de un solo botón.
   - Borrar desde la hoja, con el aviso de categoría con platos y "Categoría borrada".
   - Verificación: los criterios del borrado.
5. **Cambios sin guardar.**
   - Preguntar "¿Descartar los cambios?" al cerrar la hoja con cambios.
   - Verificación: los criterios de salida.

## Acceptance criteria

- [ ] `corepack pnpm lint` y `corepack pnpm build` terminan sin errores ni warnings nuevos.
- [ ] Sin sesión, `admin/categorias` lleva al login sin mostrar la lista.
- [ ] Categorías muestra la instrucción y las 4 categorías del seed en el orden de la carta, con su nombre en español y en inglés; "Categorías" tiene `aria-current`.
- [ ] Cada tarjeta tiene a la izquierda un asa de seis puntos y no hay flechas.
- [ ] Arrastrar "Entrantes" una posición abajo la deja segunda, sin aviso, y la carta muestra el nuevo orden en pestañas y secciones tras recargar.
- [ ] Una tarjeta se puede arrastrar de un extremo al otro de la lista y no se sale de ella.
- [ ] Soltar en el mismo sitio, o pulsar Esc durante el arrastre, no cambia ni guarda nada.
- [ ] Deslizar el dedo fuera del asa desplaza la página sin mover tarjetas; en un iPhone, arrastrar desde el asa no la desplaza.
- [ ] Con más categorías de las que caben, arrastrar cerca del borde desplaza la página.
- [ ] Con el asa enfocada, ↓ y ↑ mueven la categoría, el foco la sigue y se anuncia su posición; en los extremos no pasa nada.
- [ ] Varios movimientos seguidos acaban en el orden esperado, también tras recargar.
- [ ] Forzando temporalmente que `reorderCategories` falle, la lista vuelve al orden guardado y sale "No se pudieron guardar los cambios".
- [ ] El asa y el lápiz tienen nombre accesible con la categoría ("Mover Postres") y su zona pulsable mide al menos 44 px.
- [ ] "Nueva categoría" abre la hoja vacía con el título "Nueva categoría" y sin "Borrar categoría".
- [ ] Guardar con el nombre en español vacío o con solo espacios muestra "Escribe el nombre en español" y no guarda nada.
- [ ] Guardar "  postres " o "Postrés" como nueva muestra "Ya existe una categoría con ese nombre".
- [ ] Al editar el campo desaparece su error.
- [ ] Crear "Tapas" la añade al final, cierra la hoja y muestra "Cambios guardados".
- [ ] "Tapas" sale en la lista de platos con contador 0 y en el selector del formulario de plato; la carta no la muestra mientras está vacía.
- [ ] Tras crear un plato en "Tapas", la carta muestra la sección y su pestaña al final.
- [ ] Sin nombre en inglés, `/en/tasca-malpais` muestra "Tapas" en la pestaña, la sección y el panel.
- [ ] El lápiz de "Bebidas" abre "Editar categoría" con sus dos nombres. Renombrarla a "Vinos y bebidas" se ve en la lista, la carta y el panel, y el contador sigue diciendo "bebidas".
- [ ] Guardar "Bebidas" sin cambiar el nombre no da error de duplicado.
- [ ] Con `localStorage` lleno, guardar muestra "No queda espacio…" y la hoja sigue abierta con lo escrito; un cambio de orden que no cabe vuelve atrás con el mismo aviso.
- [ ] "Borrar categoría" en "Postres" (con platos) abre "No se puede borrar Postres" con el número de platos y un único botón "Entendido"; no borra nada.
- [ ] En una categoría vacía, "Borrar categoría" pregunta "¿Borrar …?"; "Cancelar", Esc y el fondo vuelven a la hoja sin borrar; "Borrar" la elimina, cierra la hoja y muestra "Categoría borrada", también tras recargar.
- [ ] Si otra pestaña añade un plato a una categoría antes de borrarla, el borrado falla con aviso y la categoría sigue.
- [ ] Con cambios, cerrar la hoja con ×, Esc, arrastre o fondo pregunta "¿Descartar los cambios?"; "Seguir editando" la deja abierta con lo escrito y "Descartar" la cierra sin guardar.
- [ ] Sin cambios, o tras deshacerlos a mano, la hoja se cierra sin preguntar.
- [ ] Reabrir la hoja muestra lo guardado y ningún error antiguo.
- [ ] Esc con un diálogo abierto sobre la hoja cierra solo el diálogo.
- [ ] Con todas las categorías borradas, la lista muestra "Aún no hay categorías." y "Nueva categoría".
- [ ] El aviso no mueve la lista ni el botón, y un toque sobre el aviso llega a lo que hay debajo.
- [ ] La última tarjeta y "Nueva categoría" se ven enteros por encima de la barra inferior y del aviso.
- [ ] A 320 px no hay scroll horizontal en la lista, la hoja ni los diálogos; los nombres largos se parten sin tapar los botones.
- [ ] Los campos tienen etiqueta, el error queda asociado a su campo y el texto mide 16 px; en un iPhone no hacen zoom.
- [ ] En `/en/tasca-malpais/admin/categorias` todos los textos salen en inglés.
- [ ] La carta, el filtro de alérgenos y las pantallas de las specs 05 y 06 siguen funcionando.
- [ ] No hay colores hexadecimales ni tamaños de fuente sueltos en `app/` y `components/`. Ningún archivo de `app/` ni `components/` importa `local-repository.ts`.
- [ ] A 390×844, la lista se corresponde con A6, salvo el asa en lugar de las flechas y los iconos de la barra inferior.

## Decisions

- **Sí:** dividir la 07 prevista en tres specs: categorías, restaurante y QR. **No:** una sola spec, con tres pantallas y decisiones de datos distintas.
- **Sí:** hoja inferior para crear y editar, porque son dos campos y no hay pantalla en Figma. **No:** ruta propia ni edición dentro de la tarjeta.
- **Sí:** guardar el orden al soltar. **No:** un modo de ordenar con botón Guardar, que Figma no tiene.
- **Sí:** `reorderCategories`, que escribe todo el orden de una vez. **No:** dos `saveCategory`, que pueden quedar a medias con órdenes repetidos.
- **Sí:** borrar solo categorías vacías, también en el repositorio. **No:** borrar en cascada, que pierde platos sin querer.
- **Sí:** el botón de borrar sigue activo y explica por qué no se puede. **No:** botón desactivado, que se entiende peor con lector de pantalla.
- **Sí:** nombre en inglés opcional, con respaldo al español al mostrar, como los platos. **No:** obligarlo.
- **Sí:** sin nombres duplicados en español, para que el selector del plato no tenga dos iguales.
- **Sí:** preguntar antes de descartar cambios al cerrar la hoja, como el formulario de plato.
- **Sí:** `itemLabel` no se edita; las nuevas usan "plato/platos". **No:** cuatro campos más que Figma no tiene.
- **Sí:** arrastrar desde un asa de seis puntos, decidido al revisar el paso 2. **No:** las flechas de Figma, que resultaban feas.
- **Sí:** arrastre propio con eventos de puntero. **No:** añadir una librería para una lista corta.
- **Sí:** reordenar sin aviso de éxito, porque el resultado ya se ve. **No:** "Cambios guardados" en cada movimiento.

## Risks

| Riesgo | Mitigación |
|---|---|
| Arrastrar en un móvil puede confundirse con desplazar la página | Solo arrastra el asa, que desactiva el gesto de desplazamiento. Hay un criterio en iPhone. |
| Con un lector de pantalla táctil no hay flechas de teclado | Se acepta: en iOS queda el gesto de tocar dos veces y mantener para arrastrar. |
| Al mover con teclado se pierde el foco | Las tarjetas se identifican por id y el foco se devuelve al asa de la movida. |
| El diálogo de confirmar sobre la hoja: Esc o el fondo pueden cerrar los dos | Los dos son `<dialog>` modales en la capa superior. Hay un criterio para Esc. |
| Dos pestañas abiertas pueden mandar un orden con categorías de más o de menos | `reorderCategories` falla si los ids no coinciden con los guardados; la lista se vuelve a leer y sale el aviso. |
| Otra pestaña añade platos a una categoría que se está borrando | El repositorio vuelve a comprobarlo y lanza `CategoryNotEmptyError`. |
| Sin categorías no se puede crear un plato | Se acepta: el selector queda vacío y el formulario pide elegir categoría. |
| Datos de `localStorage` guardados antes de esta spec | No cambia el formato; no hace falta migrar. |
| El copy que no viene de Figma | Se marca para revisión al aprobar. |

## What is **not** in this spec

- Datos del restaurante (spec 08) y QR (spec 09).
- Pedidos (spec 10, fase 2).
- Editar `itemLabel`, reordenar platos, ocultar categorías y borrarlas con sus platos.
- Sincronización en vivo, tests automáticos, modo oscuro y escritorio.

Cada uno de esos puntos, si se hace, va en su propia spec.
