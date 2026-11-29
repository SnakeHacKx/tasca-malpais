import type { Locale } from "./data/types";

// Moneda fija: todos los restaurantes de la plataforma están en Canarias.
const priceFormatters: Record<Locale, Intl.NumberFormat> = {
  es: new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }),
  en: new Intl.NumberFormat("en-GB", { style: "currency", currency: "EUR" }),
};

/** es → "6,50 €" (con espacio de no separación); en → "€6.50". */
export function formatPrice(priceCents: number, locale: Locale): string {
  return priceFormatters[locale].format(priceCents / 100);
}
