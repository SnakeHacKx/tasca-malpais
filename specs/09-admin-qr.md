# SPEC 09 — Panel: código QR

> **Status:** Implemented
> **Depends on:** SPEC 01, SPEC 05, SPEC 08
> **Date:** 2026-12-03
> **Objective:** Quien gestiona el restaurante ve en el panel el código QR de su carta y lo descarga en PNG para imprimirlo.

## Por qué existe esta spec

Es el quinto y último corte del panel de la fase 1. La pestaña QR sigue mostrando "Disponible pronto". Con esta spec el restaurante puede llevar la carta a las mesas sin herramientas externas.

Figma cubierto:

- **A8 `11:6701`:**
  - Cabecera `11:6702` con título `11:6703`.
  - Introducción `11:6705`.
  - Tarjeta `11:6706`: QR `11:6707` con corrección alta (`11:6708`) y sello central `11:6709`.
  - Dirección `11:6714`: etiqueta `11:6715` y enlace `11:6716`.
  - Descarga `11:6717`: botón "Descargar QR (PNG)" `15:3665` e instrucción `11:6721`.
  - Navegación `15:2493`.

Maestros (`15:4057`): Botón `15:3932`, Navegación inferior `15:4003` e iconos de interfaz `15:4059` (icono de descarga `15:3666`).

La pantalla se aparta de A8 en tres cosas:

- La etiqueta "URL de ejemplo" pasa a ser "Dirección de tu carta", y la dirección es la real.
- La dirección es un enlace que abre la carta en una pestaña nueva.
- En localhost aparece un aviso que Figma no tiene.

## Scope

**In:**

- **Pantalla QR (A8)** en `admin/qr`, en lugar de "Disponible pronto".
- **Orden:** título "Código QR", introducción, tarjeta con el QR y la dirección, botón "Descargar QR (PNG)" e instrucción de impresión.
- **Dirección codificada:** `<origen>/es/<slug>`, por ejemplo `https://tasca.example/es/tasca-malpais`.
  - Siempre en español, sea cual sea el idioma del panel. El comensal cambia de idioma en la carta.
- **Origen:**
  - Si `NEXT_PUBLIC_SITE_URL` es una URL `http` o `https` válida, se usa su origen (protocolo, dominio y puerto). La ruta de la variable se ignora.
  - Si falta o no es válida, se usa `window.location.origin`.
- **Aviso de localhost:** si el origen es `localhost`, `*.localhost`, `127.0.0.1` o `[::1]`, sale un aviso bajo la tarjeta. El QR se muestra igual.
- **QR:**
  - Generado en el navegador con el paquete `qrcode`, nivel de corrección H.
  - Se pinta en SVG con los colores `text` sobre `surface` y la zona de silencio de 4 módulos.
  - En el centro, el sello: el logo de la spec 08 si existe; si no, la montaña y las iniciales, como `RestaurantSeal`.
  - El sello ocupa como máximo el 20 % del lado del QR, sobre un círculo blanco.
  - Tiene nombre accesible: "Código QR de la carta de {name}".
- **Enlace:** la dirección completa, que abre la carta en una pestaña nueva (`target="_blank"`, `rel="noopener"`). Se parte en varias líneas si no cabe.
- **Descarga:**
  - "Descargar QR (PNG)" genera un PNG cuadrado de 1024 px, fondo blanco, el mismo QR y el mismo sello, sin texto.
  - El archivo se llama `qr-<slug>.png`.
  - El botón se desactiva mientras se genera.
  - Si falla (por ejemplo, el logo no carga), sale el aviso "No se pudo descargar el código QR" y no se descarga nada.
- **Sin datos:** la pantalla no se pinta hasta que `useMenu` devuelve `ready` y se conoce el origen (solo en el navegador).
- **Configuración:** `NEXT_PUBLIC_SITE_URL` documentada en `.env.template` y en el README.
- **Limpieza:** se borra `ComingSoon` y la clave `admin.soon`. El título pasa a `admin.qr.title`.
- **Textos** nuevos en `messages/{es,en}.json`.

**Out of scope (para otras specs):**

- Pedidos: spec 10, fase 2.
- QR por mesa, con número de mesa en la URL (llega con los pedidos).
- Tarjeta imprimible con nombre o texto, SVG o PDF descargables, y elegir tamaño o colores.
- Botón de copiar o compartir el enlace.
- QR en inglés o elegir el idioma de la URL.
- Dominio propio por restaurante y acortadores de URL.
- Estadísticas de escaneos.
- Sincronización en vivo, runner de tests, modo oscuro y escritorio.

## Data model

No cambian los tipos de `lib/data/types.ts` ni la interfaz `MenuRepository`.

Lógica nueva:

```ts
// lib/qr/menu-url.ts
/** Origen de `NEXT_PUBLIC_SITE_URL` si es http(s) válido; si no, `fallback`. */
function resolveSiteOrigin(envValue: string | undefined, fallback: string): string;
/** `${origin}/es/${slug}`. */
function menuUrl(origin: string, slug: string): string;
/** `true` para localhost, *.localhost, 127.0.0.1 y [::1]. */
function isLocalOrigin(origin: string): boolean;

// lib/qr/qr-matrix.ts
/** Módulos del QR (true = oscuro), nivel H, sin zona de silencio. */
function qrMatrix(text: string): boolean[][];

// lib/qr/qr-png.ts
const QR_PNG_SIZE = 1024;
/** PNG del QR con el sello en el centro. Falla si el logo no carga. */
function renderQrPng(
  matrix: boolean[][],
  seal: { logo?: string; monogram: string },
): Promise<Blob>;
```

Convenciones:

- La zona de silencio (4 módulos) la añaden el SVG y el PNG, no `qrMatrix`.
- El PNG dibuja los módulos alineados a píxeles enteros, para que no salgan líneas entre módulos.
- `NEXT_PUBLIC_SITE_URL` se lee en el cliente; al cambiarla hay que reconstruir.

Dependencias nuevas: `qrcode` y `@types/qrcode` (desarrollo).

Archivos:

```
app/[locale]/[restaurant]/admin/(panel)/qr/page.tsx   pantalla en lugar de "Disponible pronto"
components/admin/{qr-screen,menu-qr}.tsx               (nuevos)
components/admin/coming-soon.tsx                       (se borra)
lib/qr/{menu-url,qr-matrix,qr-png}.ts                  (nuevos)
messages/{es,en}.json
package.json, pnpm-lock.yaml
.env.template, README.md
```

Textos nuevos (`admin.qr.`):

| clave | es | en |
|---|---|---|
| `title` | Código QR | QR code |
| `intro` | Tu carta, al alcance de cada mesa. | Your menu, within reach of every table. |
| `urlLabel` | Dirección de tu carta | Your menu's address |
| `qrLabel` | Código QR de la carta de {name} | QR code for {name}'s menu |
| `download` | Descargar QR (PNG) | Download QR (PNG) |
| `printHint` | Imprime este código y colócalo en cada mesa. | Print this code and place it on every table. |
| `downloadError` | No se pudo descargar el código QR | The QR code could not be downloaded |
| `localWarning` | Estás en localhost: este código no abrirá la carta desde otro dispositivo. Define NEXT_PUBLIC_SITE_URL con la dirección pública. | You are on localhost: this code won't open the menu from another device. Set NEXT_PUBLIC_SITE_URL to the public address. |

Se borran `admin.soon.message` y `admin.soon.qrTitle`.

`title`, `intro`, `download` y `printHint` vienen de A8. El resto y todo el `en` se revisan al aprobar.

## Implementation plan

1. **Datos.**
   - Añadir `qrcode` y `@types/qrcode`.
   - Crear `lib/qr/menu-url.ts` y `lib/qr/qr-matrix.ts`.
   - Documentar `NEXT_PUBLIC_SITE_URL` en `.env.template` y README.
   - Verificación: `corepack pnpm build` pasa y el panel se ve igual.
2. **Pantalla.**
   - Añadir los textos.
   - Crear `MenuQr` (SVG con el sello) y `QrScreen` con cabecera, introducción, tarjeta, enlace y aviso de localhost. El botón aún no descarga.
   - Usarla en `admin/qr` y borrar `ComingSoon` y `admin.soon`.
   - Verificación: los criterios de la pantalla y del enlace.
3. **Descarga.**
   - Crear `renderQrPng` y conectar el botón, con el estado desactivado y el aviso de error.
   - Verificación: los criterios de la descarga.

## Acceptance criteria

- [ ] `corepack pnpm lint` y `corepack pnpm build` terminan sin errores ni warnings nuevos.
- [ ] Sin sesión, `admin/qr` lleva al login sin mostrar el QR.
- [ ] La pantalla muestra título, introducción, QR, dirección, botón e instrucción en el orden de A8; "QR" tiene `aria-current`.
- [ ] No queda "Disponible pronto" en ninguna pantalla ni `admin.soon` en los mensajes, y `coming-soon.tsx` no existe.
- [ ] Sin `NEXT_PUBLIC_SITE_URL`, en `http://localhost:3000` la dirección es `http://localhost:3000/es/tasca-malpais` y sale el aviso de localhost.
- [ ] Con `NEXT_PUBLIC_SITE_URL=https://carta.example/algo/`, la dirección es `https://carta.example/es/tasca-malpais` y no sale el aviso.
- [ ] Con `NEXT_PUBLIC_SITE_URL=ftp://x` o `no-es-url`, se usa el origen actual.
- [ ] Abierto desde la IP de la red local (por ejemplo `http://192.168.1.20:3000`), no sale el aviso y un móvil en la misma red abre la carta al escanear el QR.
- [ ] Desde `/en/tasca-malpais/admin/qr` la dirección sigue siendo `/es/tasca-malpais`.
- [ ] La cámara de un iPhone y la de un Android leen el QR de la pantalla y abren la dirección mostrada.
- [ ] Sin logo, el centro muestra la montaña y "TM"; con logo subido en la spec 08, muestra el logo, también tras recargar.
- [ ] El enlace abre la carta en una pestaña nueva.
- [ ] El QR tiene nombre accesible "Código QR de la carta de Tasca Malpaís".
- [ ] "Descargar QR (PNG)" descarga `qr-tasca-malpais.png`, de 1024×1024, fondo blanco, con el mismo sello, y se puede escanear impreso a 3 cm.
- [ ] En un iPhone, la descarga funciona en Safari.
- [ ] Forzando temporalmente que el logo no cargue, sale "No se pudo descargar el código QR" y no se descarga nada.
- [ ] El botón está desactivado mientras se genera el PNG.
- [ ] A 320 px no hay scroll horizontal; una dirección larga se parte sin salirse de la tarjeta.
- [ ] El botón mide al menos 44 px de alto y el último elemento se ve entero sobre la barra inferior.
- [ ] En `/en/tasca-malpais/admin/qr` todos los textos salen en inglés.
- [ ] La carta, el filtro de alérgenos y las pantallas de las specs 05 a 08 siguen funcionando.
- [ ] No hay colores hexadecimales ni tamaños de fuente sueltos en `app/` y `components/`. Ningún archivo de `app/` ni `components/` importa `local-repository.ts`.
- [ ] A 390×844, la pantalla se corresponde con A8, salvo las diferencias anotadas arriba y los iconos de la barra inferior.

## Decisions

- **Sí:** `NEXT_PUBLIC_SITE_URL` con respaldo al origen actual y aviso en localhost. **No:** solo el origen, que en desarrollo genera QR inútiles sin avisar. **No:** solo la variable, que rompe la demo si falta.
- **Sí:** codificar `/es/<slug>`, sin redirección. **No:** `/<slug>`, que pasa por una redirección. **No:** el idioma del panel, que no es el del comensal.
- **Sí:** paquete `qrcode` y pintar el SVG y el PNG a mano para poner el sello. **No:** implementación propia de Reed-Solomon. **No:** `qrcode-generator`, con una API más antigua.
- **Sí:** nivel de corrección H, que tolera el sello en el centro.
- **Sí:** PNG de 1024 px con QR y sello, sin texto. **No:** tarjeta imprimible, que no tiene diseño en Figma.
- **Sí:** el sello sigue a `RestaurantSeal`, con el logo si existe.
- **Sí:** la dirección es un enlace a la carta. **No:** botón de copiar, que Figma no tiene.
- **Sí:** se borra `ComingSoon`, que deja de tener usos.

## Risks

| Riesgo | Mitigación |
|---|---|
| Un logo grande o con poco contraste impide leer el QR | Nivel H y sello acotado al 20 % del lado. Hay un criterio de lectura con logo. |
| Imprimir un QR generado en localhost | Aviso visible en la pantalla y variable documentada. |
| Las iniciales en el canvas salen con otra fuente si Inter no ha cargado | Se espera a `document.fonts.ready` antes de dibujar. |
| Cambiar el slug o el dominio invalida los QR impresos | Se acepta: el slug no se edita en fase 1. Se anota para fase 2. |
| La descarga con `<a download>` no funciona igual en todos los navegadores | Hay un criterio en Safari de iPhone. |
| El copy que no viene de Figma | Se marca para revisión al aprobar. |

## What is **not** in this spec

- Pedidos y QR por mesa (spec 10, fase 2).
- Tarjeta imprimible, SVG, PDF, colores o tamaños a elegir.
- Copiar o compartir el enlace, QR en inglés y estadísticas de escaneos.
- Sincronización en vivo, tests automáticos, modo oscuro y escritorio.

Cada uno de esos puntos, si se hace, va en su propia spec.
