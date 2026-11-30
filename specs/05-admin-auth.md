# SPEC 05 — Panel: acceso y lista de platos

> **Status:** Implemented
> **Depends on:** SPEC 01, SPEC 02, SPEC 04
> **Date:** 2026-11-29
> **Objective:** Quien gestiona el restaurante entra al panel con una cuenta de demo, ve todos los platos por categoría y marca cada uno como disponible o agotado, y la carta pública lo refleja.

## Por qué existe esta spec

Es el primer corte del panel. Crea la autenticación de fase 1, el armazón con la barra inferior y la primera escritura real a través de `MenuRepository`. Con ella ya se puede enseñar el ciclo completo: marcar un plato agotado y verlo en la carta.

La autenticación es de demo y vive en el navegador. No protege datos: en fase 1 cada navegador solo puede cambiar los suyos. Supabase Auth la sustituirá cambiando la implementación, no la UI.

Figma cubierto:

- **A1 `11:5959`** y error **`11:5982`:** identidad `11:5983`, acceso `11:5990` (campos `15:3608` y `15:3620`, botón `15:3677`, error `11:6004`).
- **A2 `11:6008`:** cabecera `11:6009` con "Ver carta" `11:6011`, lista `11:6014`, botón "Nuevo plato" `15:3674`, navegación `15:2423`.
- **A9 `11:6736`:** solo el aviso "Cambios guardados" `11:6884`.

Maestros (`15:4057`): Botón `15:3932`, Switch `15:3952`, Fila de plato `15:3957`, Campo de texto `15:3984`, Navegación inferior `15:4003` e iconos de interfaz `15:4059` (`plus`, `utensils`, `list`, `store`, `qr-code`, `external-link`, `circle-alert`, `circle-check`).

## Scope

**In:**

- **Rutas** bajo `/[locale]/[restaurant]/admin`: `login`, `platos`, `categorias`, `restaurante` y `qr`. `/admin` lleva a `/admin/platos`. Un restaurante inexistente da 404.
- **Autenticación de demo** en `lib/auth/`, detrás de la interfaz `AuthRepository`, validada en el navegador.
- **Sesión persistente** en `localStorage`, por restaurante. Sigue abierta al cerrar el navegador, hasta pulsar "Cerrar sesión".
- **Protección:**
  - Sin sesión, cualquier pantalla del panel lleva a `login`.
  - Con sesión, `login` lleva a `platos`.
  - Mientras se comprueba la sesión no se muestra contenido del panel.
- **Login (A1):**
  - Sello, nombre del restaurante, "Panel del restaurante", título, campos de correo y contraseña y botón "Entrar".
  - Cualquier fallo, campos vacíos incluidos, muestra "Correo o contraseña incorrectos" bajo el botón. El aviso desaparece al editar un campo.
  - Enlace "Usar cuenta de demo" al final del formulario, que rellena los dos campos sin enviarlos.
  - Tras entrar se va siempre a `platos`.
- **Barra inferior** fija con Platos, Categorías, Restaurante y QR, con la pestaña actual resaltada.
- **Pantallas "Disponible pronto"** en Categorías, Restaurante y QR, cada una con su título. Restaurante añade el botón "Cerrar sesión".
- **Lista de platos (A2):**
  - Título "Platos" y enlace "Ver carta", que abre la carta pública en otra pestaña.
  - Una sección por categoría, en orden, con nombre y contador. El contador usa la misma regla que la carta (`itemLabel`).
  - Fila por plato: foto, nombre, precio, estado "Disponible" o "Agotado" e interruptor.
  - Botón "Nuevo plato" visible y desactivado. Las filas no son pulsables.
- **Disponibilidad:** el interruptor cambia al instante y guarda con `MenuRepository.saveDish`. Si falla, vuelve a su posición.
- **Avisos:** "Cambios guardados" o "No se pudieron guardar los cambios" sobre la barra inferior durante 3 segundos.
- **Textos** `admin.*` en `messages/{es,en}.json`. El idioma lo decide la URL; el panel no tiene selector.

**Out of scope (para otras specs):**

- Crear, editar y borrar platos, y activar "Nuevo plato" (A3–A5): spec 06.
- Categorías, datos del restaurante y QR (A6–A8): spec 07. El botón "Cerrar sesión" se queda en Restaurante.
- Validación en servidor, cookies, Supabase Auth, registro, recuperar contraseña y varios usuarios (fase 2).
- Caducidad de la sesión.
- Sincronización en vivo entre pestañas: la carta ya abierta se actualiza al recargarla.
- Runner de tests: se verifica a mano.
- Modo oscuro y diseño de escritorio.

## Data model

No cambian los tipos de la carta. Aparecen los de autenticación:

```ts
// lib/auth/auth-repository.ts
export interface Session {
  restaurantId: string;
  email: string;
  /** ISO 8601. */
  signedInAt: string;
}

export interface AuthRepository {
  getSession(restaurantId: string): Promise<Session | null>;
  /** `null` si las credenciales no valen. */
  signIn(restaurantId: string, email: string, password: string): Promise<Session | null>;
  signOut(restaurantId: string): Promise<void>;
}

// lib/auth/demo-credentials.ts
export const DEMO_CREDENTIALS: Record<string /* restaurantId */, { email: string; password: string }>;

// lib/auth/local-auth-repository.ts
export const sessionStorageKey = (restaurantId: string) => `tasca:v1:session:${restaurantId}`;

// lib/auth/index.ts
function getAuthRepository(): AuthRepository;

// lib/auth/use-session.ts
function useSession(restaurantId: string):
  | { status: "loading" }
  | { status: "anonymous" }
  | { status: "authenticated"; session: Session };

// lib/data/use-menu.ts (cambio)
function useMenu(initial: MenuSnapshot): {
  menu: MenuSnapshot;
  ready: boolean;
  /** Vuelve a leer la carta del repositorio. */
  reload: () => Promise<void>;
};
```

Convenciones:

- Cuenta de demo de `tasca-malpais`: correo `propietario@ejemplo.com` (el de Figma). La contraseña se define solo en `lib/auth/demo-credentials.ts`.
- El correo se compara sin espacios en los extremos y sin distinguir mayúsculas. La contraseña, exacta.
- En `localStorage` se guarda la `Session` en JSON, nunca la contraseña. Un valor corrupto cuenta como sin sesión. Sin `localStorage`, la sesión vive en memoria.
- La sesión se lee tras montar, para no romper el prerender ni la hidratación.
- La lista de platos no se pinta hasta que `ready` es `true`, para no guardar sobre datos del seed.

Archivos de UI nuevos:

```
app/[locale]/[restaurant]/admin/login/page.tsx
app/[locale]/[restaurant]/admin/(panel)/layout.tsx
app/[locale]/[restaurant]/admin/(panel)/page.tsx
app/[locale]/[restaurant]/admin/(panel)/{platos,categorias,restaurante,qr}/page.tsx
components/ui/{button,text-field,switch,toast}.tsx
components/admin/{login-form,panel-guard,bottom-nav,coming-soon,dish-list,dish-row}.tsx
```

`components/menu/restaurant-seal.tsx` admite además el tamaño de 80 px del login.

Textos nuevos:

| clave (`admin.`) | es | en |
|---|---|---|
| `panel` | Panel del restaurante | Restaurant panel |
| `login.title` | Entrar al panel | Sign in to the panel |
| `login.email` | Correo | Email |
| `login.emailPlaceholder` | Tu correo electrónico | Your email |
| `login.password` | Contraseña | Password |
| `login.passwordPlaceholder` | Tu contraseña | Your password |
| `login.submit` | Entrar | Sign in |
| `login.error` | Correo o contraseña incorrectos | Wrong email or password |
| `login.useDemo` | Usar cuenta de demo | Use demo account |
| `nav.label` | Secciones del panel | Panel sections |
| `nav.dishes` | Platos | Dishes |
| `nav.categories` | Categorías | Categories |
| `nav.restaurant` | Restaurante | Restaurant |
| `nav.qr` | QR | QR |
| `dishes.viewMenu` | Ver carta | View menu |
| `dishes.available` | Disponible | Available |
| `dishes.soldOut` | Agotado | Sold out |
| `dishes.availability` | Disponibilidad de {name} | Availability of {name} |
| `dishes.newDish` | Nuevo plato | New dish |
| `dishes.saved` | Cambios guardados | Changes saved |
| `dishes.saveError` | No se pudieron guardar los cambios | Changes could not be saved |
| `soon.message` | Disponible pronto | Coming soon |
| `soon.qrTitle` | Código QR | QR code |
| `logout` | Cerrar sesión | Sign out |

`useDemo`, `saveError`, `soon.message`, `logout` y todo el `en` no vienen de Figma: se revisan al aprobar.

## Implementation plan

1. **Autenticación.** Crear `lib/auth/` (interfaz, credenciales, repositorio local, `getAuthRepository` y `useSession`). Verificación: `corepack pnpm build` pasa.
2. **Login.** Añadir `admin.*` a los mensajes. Crear `Button`, `TextField`, `LoginForm` y la ruta `admin/login`, con error y cuenta de demo. Verificación: los criterios del formulario.
3. **Armazón protegido.** Crear el grupo `(panel)` con `PanelGuard`, `BottomNav`, las cuatro pantallas (todas "Disponible pronto" por ahora), la redirección de `/admin` y "Cerrar sesión". Verificación: los criterios de sesión y navegación.
4. **Lista de platos.** Crear `DishList` y `DishRow` en `platos`, con "Ver carta" y "Nuevo plato" desactivado. Verificación: los criterios de la lista.
5. **Disponibilidad.** Crear `Switch`, añadir `reload` a `useMenu` y guardar con `saveDish`, volviendo atrás si falla. Verificación: marcar un plato agotado y verlo en la carta.
6. **Avisos.** Crear `Toast` y mostrar el de éxito o el de error. Verificación: los criterios de los avisos.

## Acceptance criteria

- [ ] `corepack pnpm lint` y `corepack pnpm build` terminan sin errores ni warnings nuevos.
- [ ] Sin sesión, `/es/tasca-malpais/admin` y las cuatro pantallas del panel acaban en `/es/tasca-malpais/admin/login` sin mostrar antes su contenido.
- [ ] `/es/no-existe/admin/login` da 404.
- [ ] El login muestra sello, "Tasca Malpaís", "Panel del restaurante", "Entrar al panel", los dos campos y "Entrar".
- [ ] Enviar vacío, con correo erróneo o con contraseña errónea muestra "Correo o contraseña incorrectos" con su icono, sin cambiar de página; al editar un campo desaparece.
- [ ] "Usar cuenta de demo" rellena los dos campos y "Entrar" lleva a `platos`.
- [ ] El correo de demo en mayúsculas y con espacios también entra.
- [ ] La tecla Intro en un campo envía el formulario.
- [ ] Con sesión, abrir `login` lleva a `platos`.
- [ ] Recargar, o cerrar la pestaña y volver, mantiene la sesión.
- [ ] En `localStorage` no aparece la contraseña. Un valor corrupto en la clave de sesión lleva al login sin errores.
- [ ] Restaurante muestra "Cerrar sesión"; al pulsarlo se va al login, y el botón Atrás no vuelve a enseñar el panel.
- [ ] La barra inferior tiene las cuatro pestañas, marca la actual con `aria-current` y cada una abre su pantalla.
- [ ] Categorías y QR muestran su título y "Disponible pronto".
- [ ] Platos muestra las 4 categorías y los 12 platos del seed, en el mismo orden que la carta, con foto, nombre, precio y estado; "Ropa vieja" sale "Agotado" con el interruptor apagado.
- [ ] "Ver carta" abre `/es/tasca-malpais` en otra pestaña.
- [ ] "Nuevo plato" está desactivado y tocar una fila no hace nada.
- [ ] Cada interruptor es un `switch` con nombre accesible "Disponibilidad de …", se maneja con teclado y su zona pulsable mide al menos 44 px.
- [ ] Apagar "Bienmesabe" lo pone "Agotado" y muestra "Cambios guardados" unos 3 segundos.
- [ ] Después, la carta muestra "Bienmesabe" atenuado y "Agotado"; encenderlo lo revierte. El cambio persiste al recargar el panel.
- [ ] Forzando temporalmente que `saveDish` falle, el interruptor vuelve atrás y sale "No se pudieron guardar los cambios".
- [ ] En `/en/tasca-malpais/admin` todos los textos salen en inglés.
- [ ] Las pantallas y filas de la carta pública siguen funcionando como antes.
- [ ] La lista no tiene scroll horizontal a 320 px y su último plato se ve entero por encima del botón, el aviso y la barra.
- [ ] No hay colores hexadecimales ni tamaños de fuente sueltos en `app/` y `components/`. Ningún archivo de `app/` ni `components/` importa `local-repository.ts` ni `local-auth-repository.ts`.
- [ ] A 390×844, login, error, lista y aviso se corresponden con A1, `11:5982`, A2 y A9, salvo el enlace de demo, el botón desactivado y el texto de los campos, que mide 16 px.
- [ ] En Safari de iOS, tocar los campos del login no amplía la página.

## Decisions

- **Sí:** login más lista con disponibilidad funcional. **No:** lista de solo lectura ni solo login, porque no enseñan nada completo.
- **Sí:** validar en el navegador tras `AuthRepository`. Es coherente con los datos locales. **No:** servidor con cookies, mucho más trabajo que habrá que rehacer con Supabase.
- **Sí:** enlace "Usar cuenta de demo", para que quien prueba entre sin pedir nada. **No:** compartir las credenciales aparte.
- **Sí:** sesión persistente con "Cerrar sesión" en Restaurante. **No:** botón en la cabecera de Platos ni sesión por pestaña.
- **Sí:** "Nuevo plato" desactivado y filas sin pulsar hasta la spec 06. **No:** ocultar el botón ni avisos de "Próximamente" al tocar.
- **Sí:** las cuatro pestañas navegan y las pendientes dicen "Disponible pronto". **No:** pestañas desactivadas.
- **Sí:** panel en español e inglés según la URL, sin selector, como Figma. **No:** solo español.
- **Sí:** aviso "Cambios guardados" y vuelta atrás con aviso si falla. **No:** confiar solo en el interruptor.
- **Sí:** "Ver carta" en otra pestaña, como indica su icono `external-link`, para no perder el panel.
- **Sí:** sesión por restaurante, porque la plataforma es multi-restaurante.
- **Sí:** tras entrar se va siempre a `platos`. **No:** recordar la pantalla pedida, que no compensa con cuatro pestañas.
- **Sí:** las categorías vacías se muestran en el panel con contador 0, para que quien gestiona las vea. La carta las sigue ocultando.
- **Sí:** texto de 16 px en los campos, aunque Figma usa 15, para que Safari en iOS no haga zoom al enfocarlos. **No:** bloquear el zoom en el `viewport`, que impediría ampliar a quien lo necesita.

## Risks

| Riesgo | Mitigación |
|---|---|
| La autenticación en el navegador se puede saltar y la contraseña de demo viaja en el código | Es una demo: cada navegador solo cambia sus datos. No usar una contraseña real. Supabase Auth en fase 2. |
| Next conserva ocultas las páginas ya visitadas, y una podría mostrarse tras cerrar sesión | `useSession` y `useMenu` vuelven a leer cuando la página se muestra de nuevo. Hay un criterio con el botón Atrás. |
| Sin `localStorage`, "Cambios guardados" aparece pero el cambio se pierde al recargar | Es el comportamiento actual del repositorio (memoria). La carta lo refleja mientras no se recargue. |
| Dos pestañas del panel abiertas pueden pisarse cambios | `saveDish` lee la carta guardada y reemplaza solo el plato tocado. La sincronización en vivo queda fuera. |
| El error de guardado casi no ocurre con el repositorio local | Se verifica forzándolo. Será relevante con Supabase. |
| El copy que no viene de Figma | Se marca para revisión al aprobar. |

## What is **not** in this spec

- Crear, editar o borrar platos (spec 06).
- Categorías, datos del restaurante y QR (spec 07).
- Autenticación real, registro, recuperación de contraseña y roles (fase 2).
- Sincronización en vivo, tests automáticos, modo oscuro y escritorio.

Cada uno de esos puntos, si se hace, va en su propia spec.
