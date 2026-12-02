# SPEC 06 — Panel: crear, editar y borrar platos

> **Status:** Implemented
> **Depends on:** SPEC 01, SPEC 02, SPEC 03, SPEC 05
> **Date:** 2026-11-29
> **Objective:** Quien gestiona el restaurante crea, edita y borra platos desde el panel, con foto incluida, y la carta pública lo refleja.

## Por qué existe esta spec

Es el segundo corte del panel. La spec 05 dejó "Nuevo plato" desactivado y las filas sin pulsar. Con esta spec la carta se puede mantener entera desde el móvil, salvo las categorías.

Es la primera vez que se guardan fotos. En fase 1 viven en el navegador, que tiene poco espacio. Supabase Storage las sustituirá en fase 2 sin cambiar los formularios.

Cambia una cosa de la spec 05: el aviso ya no empuja el botón "Nuevo plato" hacia arriba. Con el botón activo, ese salto provocaría toques sin querer.

Figma cubierto:

- **A3 `11:6170` (editar):** cabecera `11:6171` con volver `11:6172`, foto `11:6177`, campos `15:3801`, `15:3600` y `15:3604`, categoría `15:2480`, alérgenos `11:6210`, recomendado `11:6262` y acciones fijas `11:6267` (guardar `15:3656`, borrar `11:6270`).
- **A4 `11:6287` (nuevo con errores):** resumen `11:6294`, foto vacía `11:6301`, campos con error `15:3683` y `15:3688`, categoría sin elegir `15:2475` y acciones `11:6390`.
- **A5 `11:6407` (confirmar borrado):** fondo atenuado `11:6568` y diálogo `11:6569` (cancelar `11:6574`, borrar `11:6576`).

Maestros (`15:4057`): Botón `15:3932`, Casilla `15:3976`, Campo de texto `15:3984`, Área de texto `26:12` e iconos de interfaz `15:4059` (`arrow-left`, `chevron-down`, `check`, `circle-alert`). Los iconos `trash-2` (`11:6934`) e `image-plus` (`11:6955`) solo aparecen en las pantallas.

## Scope

**In:**

- **Rutas** `admin/platos/nuevo` y `admin/platos/[dishId]`, protegidas como el resto del panel. Un plato inexistente lleva a la lista.
- **Lista:** "Nuevo plato" se activa. Tocar una fila abre la edición. El interruptor sigue funcionando igual y no abre nada.
- **Barra inferior:** "Platos" sigue marcada en las dos rutas nuevas.
- **Cabecera del formulario:** flecha para volver a la lista y título "Nuevo plato" o "Editar plato".
- **Campos:** foto, nombre en español e inglés, descripción en español e inglés, precio, categoría, los 14 alérgenos y "Marcar como recomendado".
- **Obligatorios:** nombre en español, precio y categoría. Los textos se guardan sin espacios en los extremos.
- **Precio:** admite coma o punto y hasta 2 decimales. Debe ser mayor que 0.
- **Categoría:** selector nativo del móvil, vacío en un plato nuevo.
- **Alérgenos:** casillas en dos columnas, en el orden de `ALLERGENS`.
- **Errores (A4):** al guardar con fallos se muestra un resumen arriba y un mensaje bajo cada campo. Cada uno desaparece al corregir su campo.
- **Guardar:** "Guardar cambios" crea o actualiza con `saveDish` y vuelve a la lista con "Cambios guardados". El botón Atrás no reabre el formulario.
- **Plato nuevo:** disponible, sin recomendar y al final de su categoría. Cambiar un plato de categoría lo manda al final de la nueva.
- **Foto:**
  - "Subir foto" en un plato sin foto y "Cambiar foto" en uno que ya la tiene.
  - Acepta JPG, PNG y WebP.
  - Se convierte en el navegador a JPEG, con el lado mayor de 1000 px como máximo, sin ampliar las pequeñas.
  - Se guarda dentro del plato, en `image`.
  - Otro formato, o un archivo que no se puede leer, muestra un mensaje bajo la foto y conserva la anterior.
  - No se puede quitar, solo sustituir.
- **Sin foto:** la carta, el detalle y la lista muestran una imagen genérica.
- **Idiomas:** si falta el nombre o la descripción en inglés, se muestra el texto en español. Una descripción vacía en los dos idiomas no deja hueco.
- **Borrado:** "Borrar plato", solo en la edición, abre un diálogo sobre el formulario. "Borrar" lo elimina con `deleteDish` y vuelve a la lista con "Plato borrado".
- **Cambios sin guardar:** la flecha y las pestañas de la barra inferior preguntan "¿Descartar los cambios?" antes de salir.
- **Diálogos:** tocar el fondo o pulsar Esc equivale a cancelar.
- **Formulario nuevo en cada visita:** al volver a abrirlo parte de lo guardado.
- **Sin espacio:** si un guardado no cabe, no se guarda nada y se avisa. En el formulario se conserva lo escrito.
- **Avisos:** flotan 3 segundos encima del botón de acción, sin moverlo, y dejan pasar los toques.
- **Textos** nuevos en `messages/{es,en}.json`.

**Out of scope (para otras specs):**

- Categorías, datos del restaurante y QR (A6–A8): spec 07.
- Reordenar platos y duplicarlos.
- Quitar, recortar o girar fotos.
- Preguntar por los cambios sin guardar al usar el botón Atrás, al recargar o al cerrar la pestaña.
- Fotos y datos en servidor, y Supabase Storage (fase 2).
- Sincronización en vivo entre pestañas.
- Runner de tests: se verifica a mano.
- Modo oscuro y diseño de escritorio.

## Data model

No cambian los campos de `Dish`. Cambia lo que puede contener `image`:

| valor de `image` | significado |
|---|---|
| ruta (`/seed/…`) | foto del seed |
| `data:image/jpeg;base64,…` | foto subida desde el panel |
| `""` | sin foto |

Lógica nueva:

```ts
// lib/data/menu-repository.ts
/** El almacenamiento está lleno: no se ha guardado nada. */
class StorageFullError extends Error {}

// lib/data/localized.ts
/** `text[locale]`, o el español si está vacío. */
function localizedText(text: LocalizedText, locale: Locale): string;

// lib/data/dish-image.ts
const DISH_PLACEHOLDER = "/icons/ui/dish-placeholder.svg";
function dishImageSrc(dish: Pick<Dish, "image">): string;

// lib/dish-draft.ts
interface DishDraft {
  nameEs: string;
  nameEn: string;
  descriptionEs: string;
  descriptionEn: string;
  /** Tal como se escribe: "9,50" o "9.50". */
  price: string;
  /** "" = sin elegir. */
  categoryId: string;
  allergens: AllergenId[];
  recommended: boolean;
  image: string;
}
type DishDraftField = "nameEs" | "price" | "categoryId";
function emptyDraft(): DishDraft;
function draftFromDish(dish: Dish, locale: Locale): DishDraft;
/** Céntimos, o `null` si no es un precio mayor que 0 con 2 decimales como máximo. */
function parsePrice(text: string): number | null;
/** Campos que faltan o no valen, en el orden del formulario. */
function validateDraft(draft: DishDraft, categories: Category[]): DishDraftField[];
/** Plato listo para guardar. `previous` falta en un plato nuevo. */
function draftToDish(draft: DishDraft, menu: MenuSnapshot, previous?: Dish): Dish;

// lib/image/resize-photo.ts
const MAX_PHOTO_SIDE = 1000;
/** Data URL JPEG. Se rechaza si el formato no se admite o no se puede leer. */
function resizePhoto(file: File): Promise<string>;
```

Convenciones:

- Id de un plato nuevo: `dish-` más 8 caracteres hexadecimales obtenidos con `crypto.getRandomValues`. No se usa `crypto.randomUUID`, que no existe al probar por `http` desde el móvil.
- `order` de un plato nuevo, o movido de categoría: el mayor de la categoría más 1. Si no cambia de categoría, se conserva.
- Al editar, `available` se conserva.
- Al editar, los alérgenos que siguen marcados mantienen su orden. Los nuevos se añaden al final, en el orden de `ALLERGENS`.
- En la edición, el precio se muestra con 2 decimales y el separador del idioma: "9,00" en `es`, "9.00" en `en`.
- Calidad del JPEG: 0,8. Las zonas transparentes quedan en blanco.
- `LocalMenuRepository` lanza `StorageFullError` cuando `localStorage` responde con `QuotaExceededError`. Sin `localStorage`, o con otro error, sigue guardando en memoria.
- El formulario no se pinta hasta que `useMenu` devuelve `ready`.

Archivos de UI:

```
app/[locale]/[restaurant]/admin/(panel)/platos/nuevo/page.tsx        (nuevo)
app/[locale]/[restaurant]/admin/(panel)/platos/[dishId]/page.tsx     (nuevo)
components/ui/{text-area,select-field,checkbox,confirm-dialog}.tsx   (nuevos)
components/ui/{text-field,button}.tsx        error en el campo; botón de peligro
components/admin/{dish-form,photo-picker}.tsx                        (nuevos)
components/admin/dish-list.tsx               "Nuevo plato" y aviso flotante
components/admin/dish-row.tsx                fila pulsable e imagen genérica
components/admin/panel-guard.tsx             avisos del panel y cambios sin guardar
components/admin/bottom-nav.tsx              activa en subrutas y pregunta antes de salir
components/menu/{dish-card,dish-detail}.tsx  respaldo en español e imagen genérica
public/icons/ui/dish-placeholder.svg                                 (nuevo)
```

Los avisos viven en `PanelGuard`, para que sobrevivan al paso del formulario a la lista. Cada pantalla los pinta sobre su botón de acción.

Textos nuevos:

| clave (`admin.`) | es | en |
|---|---|---|
| `form.newTitle` | Nuevo plato | New dish |
| `form.editTitle` | Editar plato | Edit dish |
| `form.back` | Volver | Back |
| `form.photo` | Foto del plato | Dish photo |
| `form.uploadPhoto` | Subir foto | Upload photo |
| `form.changePhoto` | Cambiar foto | Change photo |
| `form.photoHelp` | Elige una foto de tu plato. | Choose a photo of your dish. |
| `form.photoFormats` | JPG, PNG o WebP. Se optimiza automáticamente. | JPG, PNG or WebP. It is optimised automatically. |
| `form.photoError` | Usa una foto JPG, PNG o WebP. | Use a JPG, PNG or WebP photo. |
| `form.nameEs` | Nombre en español | Name in Spanish |
| `form.nameEn` | Nombre en inglés | Name in English |
| `form.descriptionEs` | Descripción en español | Description in Spanish |
| `form.descriptionEn` | Descripción en inglés | Description in English |
| `form.price` | Precio (€) | Price (€) |
| `form.category` | Categoría | Category |
| `form.categoryPlaceholder` | Selecciona una categoría | Select a category |
| `form.allergens` | Alérgenos | Allergens |
| `form.recommended` | Marcar como recomendado | Mark as recommended |
| `form.save` | Guardar cambios | Save changes |
| `form.delete` | Borrar plato | Delete dish |
| `form.errors.nameEs` | Escribe el nombre en español | Enter the name in Spanish |
| `form.errors.price` | El precio debe ser mayor que 0 | The price must be greater than 0 |
| `form.errors.categoryId` | Elige una categoría | Choose a category |
| `dialog.deleteTitle` | ¿Borrar {name}? | Delete {name}? |
| `dialog.deleteMessage` | Esta acción no se puede deshacer. | This action cannot be undone. |
| `dialog.cancel` | Cancelar | Cancel |
| `dialog.confirmDelete` | Borrar | Delete |
| `dialog.discardTitle` | ¿Descartar los cambios? | Discard changes? |
| `dialog.discardMessage` | Se perderán los cambios sin guardar. | Your unsaved changes will be lost. |
| `dialog.keepEditing` | Seguir editando | Keep editing |
| `dialog.discard` | Descartar | Discard |
| `dishes.deleted` | Plato borrado | Dish deleted |
| `dishes.storageFull` | No queda espacio para guardar. Prueba con otra foto o borra algún plato. | There is no space left to save. Try another photo or delete a dish. |

No vienen de Figma `form.back`, `form.photoError`, `form.errors.categoryId`, `dialog.discard*`, `dialog.keepEditing`, `dishes.deleted`, `dishes.storageFull` ni todo el `en`: se revisan al aprobar.

## Implementation plan

1. **Datos y carta.** Crear `localizedText`, `dishImageSrc`, la imagen genérica y `StorageFullError`. Aplicarlos en el repositorio local, `dish-card`, `dish-detail` y `dish-row`. Verificación: `corepack pnpm build` pasa y la carta se ve igual.
2. **Navegación y avisos.** Subir los avisos a `PanelGuard` y hacerlos flotantes. Crear las dos rutas con su cabecera, activar "Nuevo plato", hacer pulsables las filas y marcar "Platos" en las subrutas. Verificación: se entra y se vuelve de las dos pantallas.
3. **Formulario sin foto.** Añadir los textos. Crear `TextArea`, `SelectField`, `Checkbox`, el error de `TextField`, `lib/dish-draft.ts` y `DishForm`, con validación y guardado. Verificación: crear y editar un plato y verlo en la carta.
4. **Foto.** Crear `resizePhoto` y `PhotoPicker`, y mostrar el aviso de falta de espacio. Verificación: los criterios de la foto.
5. **Borrado.** Crear `ConfirmDialog` y el botón de peligro, y borrar desde la edición. Verificación: los criterios del borrado.
6. **Cambios sin guardar.** Registrar el formulario en `PanelGuard` y preguntar desde la flecha y la barra. Verificación: los criterios de salida.

## Acceptance criteria

- [ ] `corepack pnpm lint` y `corepack pnpm build` terminan sin errores ni warnings nuevos.
- [ ] Sin sesión, `admin/platos/nuevo` y `admin/platos/queso-asado` llevan al login sin mostrar el formulario.
- [ ] `admin/platos/no-existe` acaba en la lista.
- [ ] "Nuevo plato" abre el formulario vacío y tocar la fila de "Queso asado" abre su edición con todos sus datos.
- [ ] Tocar un interruptor cambia la disponibilidad sin abrir la edición.
- [ ] En las dos pantallas, "Platos" tiene `aria-current`.
- [ ] Guardar un plato nuevo vacío muestra el resumen y los errores de nombre, precio y categoría; no guarda nada.
- [ ] Al corregir un campo desaparecen su mensaje y su línea del resumen.
- [ ] Los precios "9", "9,5" y "9.50" se guardan como 9,00 €, 9,50 € y 9,50 €.
- [ ] Los precios vacío, "0", "-1", "abc" y "9,999" muestran "El precio debe ser mayor que 0".
- [ ] Un plato creado con nombre, precio y categoría vuelve a la lista con "Cambios guardados", al final de su categoría y disponible.
- [ ] La carta lo muestra, también tras recargar, y su detalle se abre.
- [ ] Sin textos en inglés, `/en/tasca-malpais` muestra su nombre y descripción en español.
- [ ] Sin descripción en ningún idioma, la tarjeta y el detalle no dejan hueco.
- [ ] Sin foto, la carta, el detalle y la lista muestran la imagen genérica.
- [ ] Editar nombre, precio, alérgenos y "recomendado" se refleja en la lista y en la carta.
- [ ] Cambiar la categoría de un plato lo mueve al final de la nueva y actualiza los dos contadores.
- [ ] Editar un plato agotado y guardar lo deja agotado.
- [ ] Subir una foto de 4000×3000 la muestra en el formulario; la guardada es JPEG de 1000×750.
- [ ] Una foto de 600×400 se guarda sin ampliar.
- [ ] La foto subida se ve en la lista, la carta y el detalle tras recargar.
- [ ] Elegir un PDF o un archivo de imagen corrupto muestra "Usa una foto JPG, PNG o WebP." y conserva la foto anterior.
- [ ] Con `localStorage` lleno, guardar muestra "No queda espacio…", sigue en el formulario con lo escrito y, al recargar, la carta no ha cambiado.
- [ ] Con `localStorage` lleno, un cambio de disponibilidad que no cabe vuelve atrás con el mismo aviso.
- [ ] "Borrar plato" solo aparece al editar y abre "¿Borrar {nombre}?" sobre el formulario.
- [ ] "Cancelar", Esc y tocar el fondo cierran el diálogo sin borrar ni perder lo escrito.
- [ ] "Borrar" vuelve a la lista con "Plato borrado"; el plato no está en la lista ni en la carta, tampoco tras recargar.
- [ ] Tras guardar o borrar, el botón Atrás no muestra el formulario.
- [ ] Con cambios, la flecha y cada pestaña preguntan "¿Descartar los cambios?"; "Seguir editando" no sale y "Descartar" sale sin guardar.
- [ ] Sin cambios, o tras deshacerlos a mano, la flecha y las pestañas salen sin preguntar.
- [ ] Al salir y volver a abrir un formulario, muestra lo guardado y ningún error ni aviso antiguo.
- [ ] El aviso no mueve "Nuevo plato", y un toque sobre el aviso llega a lo que hay debajo.
- [ ] El último campo y el último plato se ven enteros por encima de las barras y del aviso.
- [ ] A 320 px no hay scroll horizontal en el formulario ni en el diálogo.
- [ ] Cada campo tiene etiqueta, los errores quedan asociados a su campo y las zonas pulsables miden al menos 44 px.
- [ ] Los campos, el área de texto y el selector miden 16 px de texto; en un iPhone no hacen zoom y el campo enfocado queda visible.
- [ ] En `/en/tasca-malpais/admin` todos los textos de las pantallas nuevas salen en inglés.
- [ ] La carta, el detalle, el filtro de alérgenos y el panel de la spec 05 siguen funcionando.
- [ ] No hay colores hexadecimales ni tamaños de fuente sueltos en `app/` y `components/`. Ningún archivo de `app/` ni `components/` importa `local-repository.ts`.
- [ ] A 390×844, edición, errores y diálogo se corresponden con A3, A4 y A5, salvo el texto de 16 px, los iconos de la barra y el diálogo sobre el formulario.

## Decisions

- **Sí:** fotos en esta spec, porque un plato sin foto no enseña la demo. **No:** una spec aparte.
- **Sí:** guardar la foto como data URL dentro del plato. No cambia los tipos ni la interfaz. **No:** IndexedDB, que se tiraría al llegar Supabase.
- **Sí:** salida en JPEG de 1000 px. Safari no genera WebP desde un `canvas`.
- **Sí:** obligatorios nombre en español, precio y categoría. **No:** exigir foto o inglés.
- **Sí:** respaldo en español al mostrar. **No:** copiar el español en el campo inglés al guardar, que ocultaría qué falta por traducir.
- **Sí:** rutas propias para crear y editar, como pantallas completas en Figma. **No:** hojas inferiores.
- **Sí:** diálogo de borrado sobre el formulario, donde se pulsa. **No:** sobre la lista como dibuja A5.
- **Sí:** preguntar por los cambios en la flecha y la barra. **No:** interceptar el botón Atrás, delicado y frágil.
- **Sí:** avisar y no guardar cuando no hay espacio. **No:** caer a memoria, que parece guardado y se pierde.
- **Sí:** aviso flotante que deja pasar los toques. **No:** el aviso de la spec 05, que empuja el botón.
- **Sí:** una foto solo se sustituye, como en Figma. **No:** "Quitar foto".
- **Sí:** selector nativo para la categoría. **No:** un desplegable propio.

## Risks

| Riesgo | Mitigación |
|---|---|
| El navegador guarda unos pocos MB, del orden de 20–30 fotos | Reducir las fotos y avisar cuando no quepan. Supabase Storage en fase 2. |
| Una foto muy grande tarda o agota la memoria al reducirla | El mensaje de la foto cubre el fallo. Probar con una foto real del móvil. |
| El iPhone guarda las fotos en HEIC | Limitar `accept` a los tres formatos para que iOS convierta. |
| Con el teclado abierto en iOS, las barras fijas tapan el campo enfocado | Margen de desplazamiento en los campos y un criterio en iPhone. |
| Next conserva ocultas las pantallas visitadas y un formulario podría reaparecer con datos viejos | Reiniciarlo al ocultarse. |
| Los platos creados en el navegador no existen al generar las rutas | `generateStaticParams` con los ids del seed y `Suspense` para el resto. |
| Dos pestañas del panel abiertas pueden pisarse cambios | Se acepta, como en la spec 05. |

## What is **not** in this spec

- Categorías, datos del restaurante y QR (spec 07).
- Reordenar, duplicar o buscar platos.
- Edición de fotos.
- Almacenamiento en servidor y pedidos (fase 2).
- Sincronización en vivo, tests automáticos, modo oscuro y escritorio.

Cada uno de esos puntos, si se hace, va en su propia spec.
