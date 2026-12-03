import type { DayOfWeek, Restaurant, TimeRange } from "./data";
import { phoneFromWhatsappLink, whatsappLinkFromPhone } from "./whatsapp";

/** Días en el orden del formulario. */
export const DAYS: readonly DayOfWeek[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

export interface DayDraft {
  closed: boolean;
  /** "HH:mm" o "". */
  open: string;
  close: string;
}

/** Contenido del formulario del restaurante. */
export interface RestaurantDraft {
  /** "" = sin logo. */
  logo: string;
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

export type RestaurantDraftError =
  | { field: "name" | "whatsappPhone" | "reviewUrl" }
  | { field: "hours"; day: DayOfWeek; reason: "incomplete" | "order" };

export function draftFromRestaurant(restaurant: Restaurant): RestaurantDraft {
  return {
    logo: restaurant.logo ?? "",
    coverImage: restaurant.coverImage,
    name: restaurant.name,
    typeEs: restaurant.type.es,
    typeEn: restaurant.type.en,
    address: restaurant.address,
    whatsappPhone: phoneFromWhatsappLink(restaurant.whatsapp),
    reviewUrl: restaurant.reviewUrl,
    taxNoteEs: restaurant.taxNote.es,
    taxNoteEn: restaurant.taxNote.en,
    hours: byDay((day) => dayDraft(restaurant.openingHours[day])),
  };
}

/**
 * `saved` con las horas que `written` tenía en los días cerrados: no se guardan, pero
 * vuelven a salir si el día se abre durante la misma visita.
 */
export function keepClosedHours(saved: RestaurantDraft, written: RestaurantDraft): RestaurantDraft {
  return {
    ...saved,
    hours: byDay((day) => (saved.hours[day].closed ? written.hours[day] : saved.hours[day])),
  };
}

/** `true` si guardar `a` o `b` daría el mismo restaurante. */
export function isSameRestaurantDraft(a: RestaurantDraft, b: RestaurantDraft): boolean {
  return JSON.stringify(comparable(a)) === JSON.stringify(comparable(b));
}

/** Errores en el orden del formulario. */
export function validateRestaurantDraft(draft: RestaurantDraft): RestaurantDraftError[] {
  const errors: RestaurantDraftError[] = [];
  if (!draft.name.trim()) errors.push({ field: "name" });
  for (const day of DAYS) {
    const { closed, open, close } = draft.hours[day];
    if (closed) continue;
    if (!open || !close) errors.push({ field: "hours", day, reason: "incomplete" });
    // "HH:mm" con cero inicial: se comparan como texto.
    else if (close <= open) errors.push({ field: "hours", day, reason: "order" });
  }
  if (whatsappLinkFromPhone(draft.whatsappPhone) === null) errors.push({ field: "whatsappPhone" });
  if (!isReviewUrl(draft.reviewUrl.trim())) errors.push({ field: "reviewUrl" });
  return errors;
}

/** Restaurante listo para guardar a partir de un borrador válido. */
export function draftToRestaurant(draft: RestaurantDraft, previous: Restaurant): Restaurant {
  const whatsapp = whatsappLinkFromPhone(draft.whatsappPhone);
  if (whatsapp === null || validateRestaurantDraft(draft).length > 0) {
    throw new Error("Invalid restaurant draft");
  }

  return {
    ...previous,
    logo: draft.logo || undefined,
    coverImage: draft.coverImage,
    name: draft.name.trim(),
    type: { es: draft.typeEs.trim(), en: draft.typeEn.trim() },
    address: draft.address.trim(),
    openingHours: byDay((day) => timeRanges(draft.hours[day])),
    taxNote: { es: draft.taxNoteEs.trim(), en: draft.taxNoteEn.trim() },
    whatsapp,
    reviewUrl: draft.reviewUrl.trim(),
  };
}

/** Sin lo que se pierde al guardar: espacios, formato del número y horas de un día cerrado. */
function comparable(draft: RestaurantDraft) {
  return [
    draft.logo,
    draft.coverImage,
    draft.name.trim(),
    draft.typeEs.trim(),
    draft.typeEn.trim(),
    draft.address.trim(),
    whatsappLinkFromPhone(draft.whatsappPhone) ?? draft.whatsappPhone.trim(),
    draft.reviewUrl.trim(),
    draft.taxNoteEs.trim(),
    draft.taxNoteEn.trim(),
    DAYS.map((day) => timeRanges(draft.hours[day])),
  ];
}

/** Vacía, o una URL `https://`. */
function isReviewUrl(url: string): boolean {
  if (!url) return true;
  if (!url.startsWith("https://")) return false;
  try {
    return Boolean(new URL(url));
  } catch {
    return false;
  }
}

function byDay<T>(value: (day: DayOfWeek) => T): Record<DayOfWeek, T> {
  return Object.fromEntries(DAYS.map((day) => [day, value(day)])) as Record<DayOfWeek, T>;
}

/** El formulario admite una franja por día: de varias, muestra la primera. */
function dayDraft([range]: TimeRange[]): DayDraft {
  return range ? { closed: false, ...range } : { closed: true, open: "", close: "" };
}

function timeRanges({ closed, open, close }: DayDraft): TimeRange[] {
  return closed ? [] : [{ open, close }];
}
