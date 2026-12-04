# SPEC 09 — Ajustes del panel y de la carta

> **Status:** Implemented
> **Depends on:** SPEC 04, SPEC 06, SPEC 08
> **Date:** 2026-12-03
> **Objective:** Las acciones del panel solo ocupan pantalla cuando sirven, cada pestaña del navegador dice si es la carta o la administración, y filtrar la carta no pierde el sitio de lectura.

## Por qué existe esta spec

Es una ronda de ajustes tras usar la demo. Cuatro cosas molestan:

- "Guardar cambios" flota siempre en Plato (A4) y Restaurante (A7), aunque no haya nada que guardar. Estorba y confunde ("¿qué he cambiado?").
- "Nuevo plato" flota siempre en la lista de platos (A2), aunque un restaurante con la carta hecha casi nunca lo use.
- La pestaña del navegador dice "Tasca Malpaís" tanto en la carta como en el panel.
- Al aplicar o quitar el filtro de alérgenos la carta salta arriba del todo, y hay que volver a bajar.

Numeración: esta spec toma el 09. El QR (A8), previsto como spec 09, pasa a ser la 10, y pedidos la 11.

Figma afectado (la pantalla se aparta del diseño en estos puntos):

- **A2 `11:6008`:** acciones de la lista `11:6152` ("Nuevo plato") → icono "+" en la cabecera `11:6009`.
- **A4 `11:6287` / A3 `11:6170`:** acciones fijas `11:6267` → solo con cambios; "Borrar plato" pasa al final del formulario.
- **A7 `11:6642`:** acción fija `11:6684` → solo con cambios.
- **P4–P6 (`8:5812`, `8:6121`, `8:6289`):** sin cambio visual; cambia el scroll al aplicar el filtro.

Maestros (`15:4057`): Botón `15:3932` e iconos de interfaz `15:4059` (`plus`).

## Scope

**In:**

- **Barra "Guardar cambios" (formulario de plato, nuevo y editar, y Restaurante):**
  - Solo existe si hay cambios sin guardar, o si se está procesando una imagen. Es la misma condición que ya usa `useLeaveGuard` en cada formulario.
  - Aparece al primer cambio y desaparece al deshacerlo a mano o al guardar (Restaurante sigue en la pantalla).
  - En "Nuevo plato" también: aparece en cuanto se escribe o marca algo.
  - Mientras se procesa una imagen se ve, con el botón desactivado, como ahora.
  - Aparece con una transición corta desde abajo; sin animación con `prefers-reduced-motion`.
  - El margen inferior del formulario no cambia al aparecer o desaparecer: el contenido no salta.
  - En Restaurante, tras guardar, el foco pasa al título de la pantalla (`h1`) para no perderse con el botón.
- **"Borrar plato":** sale de la barra fija y va al final del formulario de editar plato, tras "Recomendado", con el mismo aspecto y el mismo diálogo de confirmación.
- **"Nuevo plato" (A2):**
  - Desaparece la barra fija con el botón.
  - En la cabecera, tras "Ver carta", un botón de icono "+" redondo de 44 px que lleva a `admin/platos/nuevo`. Su nombre accesible es "Nuevo plato".
- **Avisos del panel (`PanelNotice`):** sin barra fija, flotan justo encima de la barra inferior, como en Categorías. Con la barra visible, encima de ella, como ahora. Siguen sin mover nada y dejan pasar los toques.
- **Títulos de la pestaña del navegador:**
  - Carta: "{nombre} · Carta" / "{nombre} · Menu".
  - Login y panel: "Administración · {nombre}" / "Admin · {nombre}".
  - El servidor pone el nombre del seed (`generateMetadata`). En el navegador, cuando `useMenu` devuelve `ready`, el título usa el nombre guardado, por si se cambió en Restaurante.
  - Sin restaurante (slug desconocido) se mantiene el 404 actual.
- **Scroll al filtrar la carta (sustituye el "volver arriba" de la spec 04):**
  - Al aplicar un filtro distinto, o al quitarlo (banner o "Sin resultados"), se conserva la sección que se estaba leyendo: la que marca la pestaña activa.
  - Tras el cambio, esa sección queda con su título justo bajo la barra de pestañas (su `scroll-margin-top`), sin animación.
  - Si esa categoría ya no tiene platos visibles, se va a la siguiente con platos en el orden de la carta; si no hay ninguna después, a la anterior.
  - Si se estaba en la portada (la barra de pestañas aún no estaba pegada arriba), o si no queda ninguna sección, se va arriba del todo, como antes.
  - Sigue ocurriendo con la hoja ya cerrada y el scroll restaurado, como ahora.
- **Textos** nuevos en `messages/{es,en}.json`.

**Out of scope (para otras specs):**

- "Guardar cambios" de la hoja de categoría: está dentro de una hoja que se abre a propósito; no cambia.
- Cambiar el título de la pestaña según la pantalla del panel ("Platos · …").
- Cabecera compacta al hacer scroll en la carta.
- Conservar el plato exacto en pantalla al filtrar (se conserva la sección).
- QR (spec 10) y pedidos (spec 11, fase 2).
- Runner de tests: se verifica a mano.

## Data model

No introduce datos nuevos ni cambia `MenuRepository` ni los tipos de `lib/data/types.ts`.

Lógica nueva o cambiada:

```ts
// components/menu/use-allergen-filter.ts
// `commit` deja de pedir "volver arriba". `apply` y `remove` reciben, opcional,
// lo que hay que hacer con el filtro ya aplicado:
apply(afterChange?: () => void): void;
remove(afterChange?: () => void): void;

// app/[locale]/[restaurant]/menu-view.tsx (o un hook junto a él)
/** Id de categoría de la sección activa, o `null` si se está en la portada. */
function readingCategory(): string | null;
/** Lleva a la sección de `categoryId`, la siguiente con platos o la anterior; si no, arriba. */
function restoreReading(categoryId: string | null): void;

// lib/document-title.ts (nuevo)
function menuTitle(name: string, locale: Locale): string;   // "{nombre} · Carta"
function adminTitle(name: string, locale: Locale): string;  // "Administración · {nombre}"
/** Pone `document.title` con el nombre guardado cuando cambia. */
function useDocumentTitle(title: string): void;
```

La pestaña activa la conoce hoy `CategoryTabs` (estado interno). Para leerla desde la carta se expone con un `onActiveChange(id)` o una ref; la forma exacta se decide al implementar, sin duplicar el scroll-spy.

Archivos:

```
app/[locale]/layout.tsx                                     quita el título fijo
app/[locale]/[restaurant]/page.tsx                          generateMetadata (carta)
app/[locale]/[restaurant]/menu-view.tsx                     scroll al filtrar, título
app/[locale]/[restaurant]/admin/login/page.tsx              generateMetadata (admin)
app/[locale]/[restaurant]/admin/(panel)/layout.tsx          generateMetadata (admin)
components/menu/use-allergen-filter.ts                      sin "volver arriba"
components/menu/category-tabs.tsx                           expone la pestaña activa
components/admin/panel-guard.tsx                            título con el nombre guardado; aviso sin barra
components/admin/login-form.tsx                             título con el nombre guardado
components/admin/dish-list.tsx                              "+" en la cabecera, sin barra fija
components/admin/dish-form.tsx                              barra solo con cambios, "Borrar plato" al final
components/admin/restaurant-form.tsx                        barra solo con cambios, foco al guardar
lib/document-title.ts                                       (nuevo)
messages/{es,en}.json
```

Textos nuevos:

| clave | es | en |
|---|---|---|
| `meta.menuTitle` | {name} · Carta | {name} · Menu |
| `meta.adminTitle` | Administración · {name} | Admin · {name} |

El nombre accesible del "+" reutiliza `admin.dishes.newDish`.

## Implementation plan

1. **Títulos de pestaña.**
   - Añadir `meta.*`, `lib/document-title.ts` y `generateMetadata` en la carta, el login y el layout del panel; quitar el título fijo del layout raíz.
   - Aplicar el nombre guardado con `useDocumentTitle` en la carta, el login y el panel.
   - Verificación: criterios de títulos.
2. **"Nuevo plato" en la cabecera.**
   - Botón de icono "+" en la cabecera de A2; quitar la barra fija; el aviso flota sobre la barra inferior; ajustar el margen inferior de la lista.
   - Verificación: criterios de la lista de platos.
3. **Barra de guardar solo con cambios.**
   - Formulario de plato: barra condicionada, "Borrar plato" al final del formulario.
   - Restaurante: barra condicionada y foco al `h1` tras guardar.
   - Aviso: encima de la barra si existe, si no encima de la barra inferior.
   - Verificación: criterios de guardar.
4. **Scroll al filtrar.**
   - Exponer la pestaña activa de `CategoryTabs`, quitar el "volver arriba" de `useAllergenFilter` y restaurar la sección tras aplicar o quitar.
   - Verificación: criterios del filtro.

## Acceptance criteria

- [ ] `corepack pnpm lint` y `corepack pnpm build` terminan sin errores ni warnings nuevos.

Títulos:

- [ ] `/es/tasca-malpais` muestra en la pestaña "Tasca Malpaís · Carta"; `/en/tasca-malpais`, "Tasca Malpaís · Menu".
- [ ] El login y todas las pantallas del panel muestran "Administración · Tasca Malpaís" en `es` y "Admin · Tasca Malpaís" en `en`.
- [ ] Tras cambiar el nombre en Restaurante y recargar, la carta, el login y el panel usan el nombre nuevo en la pestaña.

Lista de platos (A2):

- [ ] No hay barra fija con "Nuevo plato"; la cabecera muestra "Ver carta" y un "+" de al menos 44 px.
- [ ] El "+" lleva a "Nuevo plato" y un lector de pantalla lo anuncia como "Nuevo plato" ("New dish" en `en`).
- [ ] El último plato se ve entero por encima de la barra inferior.
- [ ] Al cambiar la disponibilidad, "Cambios guardados" flota sobre la barra inferior sin mover nada.

Guardar:

- [ ] Al abrir un plato existente o Restaurante no se ve "Guardar cambios".
- [ ] Al cambiar cualquier campo aparece; al dejarlo como estaba, desaparece.
- [ ] En "Nuevo plato" no se ve hasta escribir o marcar algo.
- [ ] Al elegir una foto, logo o portada, la barra se ve con el botón desactivado mientras se procesa.
- [ ] Guardar en Restaurante muestra "Cambios guardados", oculta la barra y deja el foco en el título.
- [ ] Con un error de validación o sin espacio, la barra sigue visible con lo escrito.
- [ ] Al aparecer y desaparecer la barra el contenido no salta; con `prefers-reduced-motion` aparece sin animación.
- [ ] "Borrar plato" está al final del formulario de editar plato, no fijo, y sigue pidiendo confirmación y borrando.
- [ ] El diálogo "¿Descartar los cambios?" sigue funcionando igual que en las specs 06 y 08.
- [ ] El último campo (o "Borrar plato", o "Cerrar sesión") se ve entero por encima de las barras.

Filtro de la carta:

- [ ] Leyendo una categoría a mitad de carta, aplicar un filtro que deja platos en ella la muestra con su título bajo la barra de pestañas, y esa pestaña queda activa.
- [ ] Si el filtro deja esa categoría vacía, se muestra la siguiente con platos; si era la última con platos, la anterior.
- [ ] Quitar el filtro desde el banner o desde "Sin resultados" conserva la sección del mismo modo.
- [ ] Aplicar o quitar desde la portada (sin haber bajado) deja la página arriba del todo.
- [ ] Con un filtro que no deja ningún plato, la página queda arriba con "Sin resultados".
- [ ] Atrás tras aplicar el filtro no deshace el salto ni reabre la hoja; abrir un plato sigue funcionando.
- [ ] A 320 px no hay scroll horizontal en las pantallas tocadas.
- [ ] Todo lo demás de las specs 02 a 08 sigue funcionando. No hay colores hexadecimales ni tamaños de fuente sueltos en `app/` y `components/`.

## Decisions

- **Sí:** ocultar la barra de guardar sin cambios. Es una decisión del usuario. **No:** botón desactivado visible, que no quita el estorbo.
- **Sí:** también en "Nuevo plato", por coherencia: sin nada escrito, guardar solo daría errores.
- **Sí:** misma condición que `useLeaveGuard` para mostrar la barra: lo que pregunta al salir es lo que se puede guardar.
- **Sí:** "Borrar plato" al final del formulario. **No:** una barra fija solo para borrar, que vuelve a estorbar.
- **Sí:** margen inferior fijo. **No:** ajustarlo al aparecer la barra, que movería el campo que se está editando.
- **Sí:** "+" de icono en la cabecera de A2. Es una decisión del usuario. **No:** botón con texto en la cabecera, que compite con "Ver carta". **No:** al final de la lista, que obliga a bajar.
- **Sí:** "Administración · {nombre}" y "{nombre} · Carta". Es una decisión del usuario. **No:** el nombre de cada pantalla del panel, largo en móvil.
- **Sí:** nombre del seed en el servidor y nombre guardado en el navegador, porque lo editado vive en `localStorage`.
- **Sí:** conservar la sección en pantalla al filtrar. Es una decisión del usuario y revoca la decisión de la spec 04 ("volver arriba"). **No:** conservar `scrollY`, que con la cabecera de otro alto deja al lector en otra sección. **No:** anclar al plato exacto, más complejo para poca diferencia.
- **Sí:** el "Guardar cambios" de la hoja de categoría no cambia: la hoja se abre para guardar.

## Risks

| Riesgo | Mitigación |
|---|---|
| Al pulsar "Guardar cambios" en Restaurante el botón desaparece y el foco se pierde | El foco pasa al `h1`; el aviso se anuncia con `role="status"`. |
| Quien busca "Nuevo plato" no reconoce el "+" | Es el icono habitual para crear, con nombre accesible; mismo icono que "Nueva categoría". |
| Next sobrescribe `document.title` al navegar entre pantallas del panel | `useDocumentTitle` vuelve a ponerlo cuando cambia la ruta o el nombre. |
| Un instante con el nombre del seed en la pestaña tras recargar | Se acepta: es el mismo parpadeo de `useMenu` desde la spec 01. |
| La cabecera cambia de alto al filtrar (portada ↔ cabecera compacta) | Se ancla al título de la sección, no a una posición en píxeles. |
| La pestaña activa no se ha actualizado aún si se filtra justo tras un scroll rápido | Se lee al aplicar, con la hoja ya cerrada y el scroll restaurado. |

## What is **not** in this spec

- La hoja de categoría, títulos por pantalla, cabecera compacta al hacer scroll y anclar al plato exacto.
- QR (spec 10) y pedidos (spec 11, fase 2).
- Tests automáticos.

Cada uno de esos puntos, si se hace, va en su propia spec.
