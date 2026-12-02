import type { Locale, LocalizedText } from "./types";

/** `text[locale]`, o el español si está vacío. */
export function localizedText(text: LocalizedText, locale: Locale): string {
  return text[locale] || text.es;
}
