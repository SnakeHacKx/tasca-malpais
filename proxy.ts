import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

// Next 16 renombra `middleware` a `proxy`; next-intl devuelve una función válida como export por defecto.
export default createMiddleware(routing);

export const config = {
  // Todo menos /api, /_next, /_vercel y archivos con extensión (imágenes del seed, iconos, favicon).
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
