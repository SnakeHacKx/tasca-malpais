import type { Locale } from "@/lib/data";
import en from "@/messages/en.json";
import es from "@/messages/es.json";

// Se leen los mensajes sin `next-intl`: sirve igual en `generateMetadata` y en el navegador.
const META: Record<Locale, typeof es.meta> = { es: es.meta, en: en.meta };

// Con función de reemplazo: un nombre con "$" se escribe tal cual.
const withName = (template: string, name: string) => template.replace("{name}", () => name);

/** Título de la pestaña en la carta pública. */
export const menuTitle = (name: string, locale: Locale) => withName(META[locale].menuTitle, name);

/** Título de la pestaña en el login y el panel. */
export const adminTitle = (name: string, locale: Locale) =>
  withName(META[locale].adminTitle, name);
