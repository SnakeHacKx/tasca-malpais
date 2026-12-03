# Tasca Malpaís

Carta digital interactiva y panel de administración para bares y restaurantes. Es una demo comercial; el primer restaurante es "Tasca Malpaís", en Tenerife. Las pantallas están pensadas para móvil (390×844).

En la fase actual no hay base de datos: los datos salen de un archivo JSON de ejemplo (el _seed_) y los cambios se guardan en el navegador (`localStorage`).

## Requisitos

- Node.js 20.9 o superior.
- pnpm, a través de corepack (viene con Node 24 y versiones anteriores). No hace falta instalarlo globalmente.

## Instalación

```bash
export COREPACK_ENABLE_DOWNLOAD_PROMPT=0   # evita la pregunta de descarga de corepack
corepack pnpm install
```

## Desarrollo

```bash
corepack pnpm dev
```

Abre <http://localhost:3000>. Los cambios en el código se ven al guardar.

## Build de producción

```bash
corepack pnpm build   # compila
corepack pnpm start   # sirve la versión compilada en el puerto 3000
```

Tras cambiar el código hay que volver a ejecutar `build`.

## Revisión del código

```bash
corepack pnpm lint
```

Todavía no hay tests automáticos.

## Direcciones

| Pantalla             | Ruta                              |
| -------------------- | --------------------------------- |
| Carta en español     | `/es/tasca-malpais`               |
| Carta en inglés      | `/en/tasca-malpais`               |
| Acceso al panel      | `/es/tasca-malpais/admin/login`   |

## Dirección pública (código QR)

El código QR del panel lleva a `<origen>/es/tasca-malpais`. El origen sale de la variable `NEXT_PUBLIC_SITE_URL`; sin ella, de la dirección con la que se abre el panel.

Para fijarla, copia `.env.template` a `.env.local` y escribe la dirección pública:

```bash
NEXT_PUBLIC_SITE_URL=https://carta.ejemplo.com
```

La variable se incorpora al compilar: tras cambiarla hay que volver a ejecutar `build` (o reiniciar `dev`). No imprimas un QR generado en `localhost`, porque no abre nada desde otro dispositivo.

## Cuenta de demo del panel

| Correo                    | Contraseña     |
| ------------------------- | -------------- |
| `propietario@ejemplo.com` | `malpais-demo` |

En la pantalla de acceso, "Usar cuenta de demo" rellena los dos campos.

Es una cuenta pública de demostración: está en el código (`lib/auth/demo-credentials.ts`) y no protege nada. No pongas ahí ni aquí una contraseña real. En la fase 2 se sustituirá por Supabase Auth.

## Verlo en el celular

El computador y el celular deben estar en la misma red wifi.

**1. Averigua la IP del computador** (macOS):

```bash
ipconfig getifaddr $(route -n get default | awk '/interface/{print $2}')
```

En Windows se usa `ipconfig` (campo "Dirección IPv4") y en Linux `hostname -I`.

**2. Arranca el servidor** de una de estas dos formas. Sustituye `TU_IP` por la del paso 1.

Desarrollo, con recarga al guardar:

```bash
corepack pnpm dev -H TU_IP
```

Producción, para enseñar la demo:

```bash
corepack pnpm build
corepack pnpm start
```

**3. Abre en el celular** `http://TU_IP:3000/es/tasca-malpais`.

A tener en cuenta:

- En desarrollo, `-H TU_IP` es necesario. Sin él, Next.js bloquea las peticiones desde otros equipos y la página no responde a los toques.
- Con `-H TU_IP`, en el computador también hay que usar `http://TU_IP:3000` en lugar de `localhost`.
- Solo puede haber un `pnpm dev` a la vez en esta carpeta. Cierra el anterior con `Ctrl+C`.
- Si macOS pregunta si `node` puede aceptar conexiones entrantes, permítelo.
- Algunas redes públicas o de invitados no dejan que los equipos se vean entre sí.

## Datos

- Los datos iniciales están en `lib/data/seed/tasca-malpais.json` y las imágenes en `public/seed/tasca-malpais/`.
- Los cambios del panel se guardan en el navegador donde se hacen. **No se comparten entre el computador y el celular**, ni entre `localhost` y la IP.
- Cuando un navegador ya tiene cambios guardados, deja de ver las modificaciones del seed (salvo un logo nuevo, si no se había elegido otro). Para volver al seed, borra los datos del sitio (`localStorage`).

## Estructura

| Carpeta       | Contenido                                                        |
| ------------- | ---------------------------------------------------------------- |
| `app/`        | Rutas: carta pública y panel (`/[locale]/[restaurant]`)          |
| `components/` | Componentes de la carta, del panel y comunes                     |
| `lib/`        | Datos (`MenuRepository`), autenticación y lógica                 |
| `messages/`   | Textos de la interfaz en español e inglés                        |
| `specs/`      | Especificaciones de cada funcionalidad                           |

La interfaz solo accede a los datos a través de `MenuRepository`.

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4 y `next-intl`.

## Forma de trabajo

El proyecto se desarrolla guiado por specs: `/spec` redacta una, se aprueba a mano y `/spec-impl` la implementa. Los detalles, el diseño en Figma y las convenciones están en [`CLAUDE.md`](CLAUDE.md).
