import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

/** Navegación consciente del idioma: añade el prefijo `/es` o `/en` a las rutas. */
export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);
