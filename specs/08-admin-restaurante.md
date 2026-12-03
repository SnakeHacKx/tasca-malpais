# SPEC 08 — Panel: datos del restaurante

> **Status:** Implemented
> **Depends on:** SPEC 01, SPEC 02, SPEC 05, SPEC 06
> **Date:** 2026-12-03
> **Objective:** Quien gestiona el restaurante edita su logo, portada, textos, contacto y horario desde el panel, y la carta pública lo refleja.

## Por qué existe esta spec

Es el cuarto corte del panel. Con las specs 06 y 07 la carta se mantiene desde el móvil, pero la identidad, el contacto y el horario siguen fijos en el seed. Con esta spec la demo se puede adaptar a otro bar sin tocar código.

Figma cubierto:

- **A7** `11:6642`**:**
  - Cabecera `11:6643` con título `11:6644`.
  - Logo `11:6647`: sello `11:6648` y "Cambiar logo" `11:6654`.
  - Portada `11:6657`: imagen `11:6659` y "Cambiar portada" `11:6661`.
  - Campos nombre `15:3584`, dirección `15:3596`, horario `15:3616`, WhatsApp `15:3588` y reseña de Google `15:3592`.
  - Acción fija `11:6684` ("Guardar cambios" `15:3650`) y navegación `15:3729`.

Maestros (`15:4057`): Botón `15:3932`, Campo de texto `15:3984`, Navegación inferior `15:4003` e iconos de interfaz `15:4059`. Los iconos `upload` (`11:7042`) y `camera` (`11:7045`) están en la pantalla.

La pantalla se aparta de A7 en tres cosas:

- El horario es un editor por día, no un campo de texto.
- Añade "Tipo" y "Nota de impuestos", en español e inglés.
- "Cerrar sesión" sigue al final de la pantalla.

## Scope

**In:**

- **Pantalla Restaurante (A7)** en `admin/restaurante`, en lugar de "Disponible pronto".
- **Orden:** logo, portada, nombre, tipo (es, en), dirección, horario, WhatsApp, reseña de Google, nota de impuestos (es, en) y "Cerrar sesión".
- **Logo:**
  - "Cambiar logo" acepta PNG, JPG y WebP.
  - Se convierte en el navegador a PNG, con el lado mayor de 512 px como máximo, sin ampliar. La transparencia se conserva.
  - Si hay logo, sustituye al sello en la portada de la carta, la cabecera compacta, el login y esta pantalla.
  - Se ve entero dentro del círculo, sin recortar sus proporciones.
  - Sin logo, se ve el sello con la montaña y las iniciales.
  - No se puede quitar, solo sustituir.
- **Logo del seed:** si el PNG de la demo está entregado al implementar, va en `public/seed/tasca-malpais/logo.png` y en el `logo` del seed. Si no, el seed queda sin logo y nada más cambia.
- **Portada:**
  - "Cambiar portada" acepta los mismos formatos.
  - Se convierte a JPEG, con el lado mayor de 1600 px como máximo, sin ampliar.
- **Imagen no válida:** otro formato, o un archivo que no se puede leer, muestra un mensaje bajo la imagen y conserva la anterior.
- **Textos:**
  - Solo el nombre es obligatorio.
  - Se guardan sin espacios en los extremos.
  - Si falta el inglés del tipo o de la nota, se muestra el español.
- **Campos vacíos en la carta:** sin tipo, dirección o nota de impuestos no queda hueco. Sin WhatsApp o sin reseña no sale su botón.
- **WhatsApp:**
  - Se escribe el número con prefijo de país, por ejemplo "+34 600 000 000".
  - Admite espacios, guiones, paréntesis y un "+" inicial. Debe tener de 8 a 15 dígitos.
  - Se guarda como enlace `https://wa.me/<dígitos>`.
  - El campo muestra "+" y los dígitos.
- **Reseña de Google:** vacía, o una URL que empiece por `https://`.
- **Horario:**
  - Una fila por día, de lunes a domingo.
  - Cada fila tiene casilla "Cerrado", apertura y cierre con selector de hora nativo.
  - Una franja por día. Con "Cerrado" marcado, las horas se desactivan.
  - Un día abierto necesita las dos horas, y el cierre debe ser posterior a la apertura.
- **Errores:** al guardar con fallos sale un resumen arriba y un mensaje bajo cada campo o día, como en la spec 06. Cada uno desaparece al corregirlo.
- **Guardar:**
  - "Guardar cambios" queda fijo sobre la barra inferior.
  - Guarda con `saveRestaurant`, sigue en la pantalla y muestra "Cambios guardados".
  - Está desactivado mientras se procesa una imagen.
- **Sin espacio:** si un guardado no cabe, no se guarda nada, sale el aviso de la spec 06 y se conserva lo escrito.
- **Cambios sin guardar:** las pestañas de la barra inferior preguntan "¿Descartar los cambios?" con el diálogo de la spec 06.
- **Formulario nuevo en cada visita:** parte de lo guardado y sin errores.
- **Carta y login:** reflejan lo guardado al recargarlos.
- **Textos** nuevos en `messages/{es,en}.json`.

**Out of scope (para otras specs):**

- QR (A8): spec 09.
- Pedidos: spec 10, fase 2.
- Editar las iniciales del sello (`monogram`), la zona horaria o el slug.
- Dos o más franjas por día, franjas que cruzan la medianoche y días festivos.
- Copiar el horario de un día a los demás.
- Quitar el logo o la portada, recortarlos o girarlos.
- Logos en SVG.
- Preguntar por los cambios al usar Atrás, "Cerrar sesión", recargar o cerrar la pestaña.
- Datos en servidor y Supabase Storage (fase 2).
- Sincronización en vivo, runner de tests, modo oscuro y escritorio.

## Data model

Cambia un campo de `Restaurant`:

```ts
// lib/data/types.ts
interface Restaurant {
  // …
  /** Ruta o data URL PNG. Si falta, se ve el sello con las iniciales. */
  logo?: string;
}
```

No cambia la interfaz `MenuRepository`. `openingHours` mantiene su tipo.

Lógica nueva:

```ts
// lib/image/resize-photo.ts
/** Data URL en `type`, con el lado mayor de `maxSide` como máximo, sin ampliar. */
function resizeImage(
  file: File,
  options: { maxSide: number; type: "image/jpeg" | "image/png" },
): Promise<string>;
const MAX_COVER_SIDE = 1600;
const MAX_LOGO_SIDE = 512;
// `resizePhoto` sigue igual por fuera y usa `resizeImage`.

// lib/whatsapp.ts
/** Enlace `https://wa.me/<dígitos>`, "" si el texto está vacío, o `null` si no vale. */
function whatsappLinkFromPhone(phone: string): string | null;
/** "+<dígitos>", o "" si el enlace no es de `wa.me`. */
function phoneFromWhatsappLink(link: string): string;

// lib/restaurant-draft.ts
interface DayDraft {
  closed: boolean;
  /** "HH:mm" o "". */
  open: string;
  close: string;
}
interface RestaurantDraft {
  logo: string; // "" = sin logo
  coverImage: string;
  name: string;
  typeEs: string;
  typeEn: string;
  address: string;
  whatsappPhone: string;
  reviewUrl: string;
  taxNoteEs: string;
  taxNoteEn: string;
  hours: Record<DayOfWeek, DayDraft>;
}
type RestaurantDraftError =
  | { field: "name" | "whatsappPhone" | "reviewUrl" }
  | { field: "hours"; day: DayOfWeek; reason: "incomplete" | "order" };
function draftFromRestaurant(restaurant: Restaurant): RestaurantDraft;
/** `true` si guardar `a` o `b` daría el mismo restaurante. */
function isSameRestaurantDraft(a: RestaurantDraft, b: RestaurantDraft): boolean;
/** Errores en el orden del formulario. */
function validateRestaurantDraft(draft: RestaurantDraft): RestaurantDraftError[];
/** Restaurante listo para guardar. */
function draftToRestaurant(draft: RestaurantDraft, previous: Restaurant): Restaurant;
```

Convenciones:

- Un día cerrado se guarda como `[]`. Un día abierto, como `[{ open, close }]`.
- Si un día guardado tuviera varias franjas, el formulario muestra la primera y al guardar queda solo esa.
- Un día que se desmarca de "Cerrado" aparece con las horas vacías, salvo que ya se hubieran escrito en esta visita.
- `id`, `slug`, `monogram` y `timezone` se conservan.
- Un restaurante guardado sin `logo` sigue siendo válido. Al leerlo toma el `logo` del seed, si el seed tiene uno, porque el logo no se puede quitar. El resto de lo guardado no cambia.
- La pantalla no se pinta hasta que `useMenu` devuelve `ready`.

Archivos de UI:

```
app/[locale]/[restaurant]/admin/(panel)/restaurante/page.tsx   formulario en lugar de "Disponible pronto"
components/admin/{restaurant-form,logo-picker,cover-picker,opening-hours-editor}.tsx   (nuevos)
components/menu/restaurant-seal.tsx      muestra el logo si existe
components/menu/restaurant-hero.tsx      logo, tipo con respaldo
components/menu/compact-header.tsx       logo, tipo con respaldo
components/menu/restaurant-footer.tsx    respaldo y campos vacíos ocultos
components/admin/login-form.tsx          logo
components/admin/coming-soon.tsx         sin "nav.restaurant"
lib/data/types.ts
lib/image/resize-photo.ts
lib/{whatsapp,restaurant-draft}.ts       (nuevos)
```

Textos nuevos:

| clave (`admin.restaurant.`) | es | en |
|---|---|---|
| `logo` | Logo del restaurante | Restaurant logo |
| `changeLogo` | Cambiar logo | Change logo |
| `cover` | Foto de portada | Cover photo |
| `changeCover` | Cambiar portada | Change cover |
| `imageError` | Usa una imagen JPG, PNG o WebP. | Use a JPG, PNG or WebP image. |
| `name` | Nombre | Name |
| `typeEs` | Tipo en español | Type in Spanish |
| `typeEn` | Tipo en inglés | Type in English |
| `address` | Dirección | Address |
| `hours` | Horario | Opening hours |
| `closed` | Cerrado | Closed |
| `opens` | Abre | Opens |
| `closes` | Cierra | Closes |
| `days.mon` … `days.sun` | Lunes … Domingo | Monday … Sunday |
| `whatsapp` | WhatsApp | WhatsApp |
| `whatsappPlaceholder` | Añade el número con prefijo de país | Add the number with country code |
| `reviewUrl` | Enlace de reseñas de Google | Google reviews link |
| `reviewUrlPlaceholder` | Pega el enlace de tus reseñas | Paste your reviews link |
| `taxNoteEs` | Nota de impuestos en español | Tax note in Spanish |
| `taxNoteEn` | Nota de impuestos en inglés | Tax note in English |
| `errors.name` | Escribe el nombre del restaurante | Enter the restaurant name |
| `errors.whatsappPhone` | Escribe un número con prefijo de país | Enter a number with country code |
| `errors.reviewUrl` | El enlace debe empezar por https:// | The link must start with https:// |
| `errors.hoursIncomplete` | {day}: indica apertura y cierre | {day}: enter opening and closing times |
| `errors.hoursOrder` | {day}: el cierre debe ser posterior a la apertura | {day}: closing time must be after opening time |

"Guardar cambios" reutiliza `form.save`. Los avisos reutilizan `dishes.saved`, `dishes.saveError` y `dishes.storageFull`.

Vienen de A7 las etiquetas y botones de logo, portada, nombre, dirección, horario y WhatsApp. `reviewUrl` y `reviewUrlPlaceholder` se confirmaron contra `15:3592` al implementar. El resto y todo el `en` se revisan al aprobar.

## Implementation plan

1. **Datos y carta.**
   - Añadir `Restaurant.logo` y `resizeImage`.
   - Mostrar el logo en `RestaurantSeal` y en sus tres usos.
   - Aplicar el respaldo de idioma y ocultar los campos vacíos en la portada, la cabecera compacta y el pie.
   - Verificación: `corepack pnpm build` pasa y la carta y el login se ven igual.
2. **Formulario de textos.**
   - Añadir los textos.
   - Crear `lib/whatsapp.ts`, `lib/restaurant-draft.ts` y `RestaurantForm` con los campos de texto, la validación, el guardado y "Cerrar sesión".
   - Verificación: los criterios de textos y de guardado.
3. **Logo y portada.**
   - Crear `LogoPicker` y `CoverPicker`, con el error de imagen y el aviso de falta de espacio.
   - Verificación: los criterios de las imágenes.
4. **Horario.**
   - Crear `OpeningHoursEditor` y sus errores por día.
   - Verificación: los criterios del horario.
5. **Cambios sin guardar.**
   - Registrar el formulario con `useLeaveGuard` y reiniciarlo al ocultarse.
   - Verificación: los criterios de salida.

## Acceptance criteria

- [ ] `corepack pnpm lint` y `corepack pnpm build` terminan sin errores ni warnings nuevos.
- [ ] Sin sesión, `admin/restaurante` lleva al login sin mostrar el formulario.
- [ ] La pantalla muestra los datos del seed, y "Restaurante" tiene `aria-current`.
- [ ] Guardar sin tocar nada deja la carta igual y muestra "Cambios guardados".
- [ ] Guardar con el nombre vacío o con solo espacios muestra "Escribe el nombre del restaurante" y no guarda nada.
- [ ] Cambiar nombre, tipo, dirección y nota de impuestos se ve en la carta tras recargar; el nombre también en el login.
- [ ] Sin tipo ni nota en inglés, `/en/tasca-malpais` muestra los textos en español.
- [ ] Con tipo, dirección y nota vacíos, la portada, la cabecera compacta y el pie no dejan huecos.
- [ ] "+34 600 11 22 33" se guarda como `https://wa.me/34600112233` y el campo muestra "+34600112233".
- [ ] "1234", "abc" y un número de 16 dígitos muestran "Escribe un número con prefijo de país".
- [ ] Sin WhatsApp no sale su botón en la carta; sin reseña no sale el suyo.
- [ ] "http://ejemplo.com" y "ejemplo" en la reseña muestran "El enlace debe empezar por https://".
- [ ] Un PNG de 1024×1024 con transparencia se guarda como PNG de 512×512 que la conserva.
- [ ] El logo subido se ve en la portada, la cabecera compacta, el login y A7, tras recargar.
- [ ] Un logo apaisado se ve entero dentro del círculo, sin deformarse.
- [ ] Sin logo guardado ni en el seed, las cuatro ubicaciones muestran el sello como antes.
- [ ] Con datos guardados antes de que el seed tuviera logo, se ve el logo del seed y se conservan los demás cambios.
- [ ] Una portada de 4000×3000 se guarda como JPEG de 1600×1200 y se ve en la carta.
- [ ] Un PDF o una imagen corrupta, como logo o portada, muestra "Usa una imagen JPG, PNG o WebP." y conserva la anterior.
- [ ] El horario muestra los 7 días de lunes a domingo con 12:30 y 23:00.
- [ ] Marcar "Cerrado" en el día actual hace que la carta diga "Cerrado hoy".
- [ ] Cambiar las horas del día actual se refleja en la línea de horario de la carta.
- [ ] Un cierre igual o anterior a la apertura muestra el error de orden bajo ese día y no guarda nada.
- [ ] Un día abierto sin alguna hora muestra el error de horas incompletas.
- [ ] Al corregir un campo o un día desaparecen su mensaje y su línea del resumen.
- [ ] Con `localStorage` lleno, guardar muestra "No queda espacio…", conserva lo escrito y, al recargar, nada ha cambiado.
- [ ] Con cambios, cada pestaña pregunta "¿Descartar los cambios?"; "Seguir editando" no sale y "Descartar" sale sin guardar.
- [ ] Sin cambios, tras deshacerlos a mano o recién guardados, las pestañas salen sin preguntar.
- [ ] Al salir y volver, la pantalla muestra lo guardado y ningún error ni aviso antiguo.
- [ ] "Cerrar sesión" sigue funcionando.
- [ ] El aviso no mueve "Guardar cambios", y el último elemento de la pantalla se ve entero por encima de las barras.
- [ ] A 320 px no hay scroll horizontal, tampoco en las filas del horario.
- [ ] Cada campo tiene etiqueta, las horas incluyen el día en su nombre accesible, los errores quedan asociados y las zonas pulsables miden al menos 44 px.
- [ ] Los campos miden 16 px de texto; en un iPhone no hacen zoom y el selector de hora funciona.
- [ ] En `/en/tasca-malpais/admin/restaurante` todos los textos salen en inglés.
- [ ] La carta, el filtro de alérgenos y las pantallas de las specs 05, 06 y 07 siguen funcionando.
- [ ] No hay colores hexadecimales ni tamaños de fuente sueltos en `app/` y `components/`. Ningún archivo de `app/` ni `components/` importa `local-repository.ts`.
- [ ] A 390×844, la pantalla se corresponde con A7, salvo las diferencias anotadas arriba y los iconos de la barra inferior.

## Decisions

- **Sí:** editor de horario por día, porque la carta calcula "Abierto/Cerrado" por día. **No:** el campo de texto de Figma, que no se puede interpretar con seguridad.
- **No:** un mismo horario para toda la semana, que no permite días de cierre.
- **Sí:** una franja por día. **No:** dos franjas, con más campos y validación de solapes.
- **Sí:** selector de hora nativo. **No:** escribir la hora a mano.
- **Sí:** logo como imagen opcional que sustituye al sello en todas partes. **No:** editar solo las iniciales.
- **Sí:** guardar el logo en PNG para conservar la transparencia. **No:** JPEG, ni SVG, que permite contenido activo.
- **Sí:** logo y portada solo se sustituyen, como las fotos de la spec 06.
- **Sí:** añadir tipo y nota de impuestos, que salen en la carta y no están en A7.
- **Sí:** solo el nombre es obligatorio, y lo vacío se oculta en la carta.
- **Sí:** pedir el número de WhatsApp y guardar el enlace. **No:** pedir el enlace `wa.me`.
- **Sí:** quedarse en la pantalla al guardar, porque es una pestaña y no tiene a dónde volver.
- **Sí:** preguntar por los cambios sin guardar en las pestañas, como en la spec 06.

## Risks

| Riesgo | Mitigación |
|---|---|
| La portada y el logo compiten por el espacio con las fotos de los platos | Tamaños acotados y aviso de falta de espacio. Supabase Storage en fase 2. |
| Un PNG fotográfico de 512 px pesa más que un JPEG | El lado queda acotado a 512 px. |
| Un navegador con datos guardados no ve los cambios posteriores del seed | Se acepta: lo guardado manda, salvo el logo que falta. Para ver el resto del seed se borra `localStorage`. |
| Al recargar se ve un instante el seed antes de lo guardado, también el logo | Se acepta: es el comportamiento de `useMenu` desde la spec 01. |
| Un logo con texto pequeño no se lee en el círculo de 44 px | Se recomienda un símbolo simple. El nombre ya aparece al lado. |
| El selector de hora cambia de aspecto entre navegadores | El valor es siempre "HH:mm". Hay un criterio en iPhone. |
| Con el teclado abierto en iOS, las barras fijas tapan el campo | El mismo margen de desplazamiento de la spec 06. |
| El copy que no viene de Figma | Se marca para revisión al aprobar. |

## What is **not** in this spec

- QR (spec 09) y pedidos (spec 10, fase 2).
- Iniciales del sello, zona horaria, slug, varias franjas y festivos.
- Quitar o editar imágenes, y logos en SVG.
- Almacenamiento en servidor, sincronización en vivo, tests automáticos, modo oscuro y escritorio.

Cada uno de esos puntos, si se hace, va en su propia spec.
