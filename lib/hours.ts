import type { DayOfWeek, Restaurant, TimeRange } from "./data/types";

export type OpenStatus =
  | { state: "open"; range: TimeRange } // ahora dentro de una franja
  | { state: "opens-later"; opensAt: string } // hoy aún no ha abierto o hay otra franja más tarde
  | { state: "closed-today" }; // hoy sin franjas, o ya cerró

/** Día de la semana y hora "HH:mm" de `date` vistos desde `timezone`. */
function toLocalTime(date: Date, timezone: string): { day: DayOfWeek; time: string } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";

  return {
    // En "en-US" el día corto es "Mon", "Tue"…, que en minúsculas es un `DayOfWeek`.
    day: part("weekday").toLowerCase() as DayOfWeek,
    time: `${part("hour")}:${part("minute")}`,
  };
}

/**
 * Estado del horario en el instante `now`, calculado en la zona horaria del restaurante.
 *
 * Cada franja es `[open, close)`: a la hora de cierre ya está cerrado.
 * Las horas son "HH:mm" con cero inicial, así que se comparan como texto.
 * No se admiten franjas que crucen la medianoche: se asume `close > open` en el mismo día.
 */
export function getOpenStatus(
  openingHours: Restaurant["openingHours"],
  timezone: string,
  now: Date,
): OpenStatus {
  const { day, time } = toLocalTime(now, timezone);
  const ranges = openingHours[day];

  const current = ranges.find((range) => range.open <= time && time < range.close);
  if (current) return { state: "open", range: current };

  // La apertura posterior más cercana, sin depender del orden de las franjas.
  const [opensAt] = ranges
    .map((range) => range.open)
    .filter((open) => open > time)
    .sort();
  return opensAt ? { state: "opens-later", opensAt } : { state: "closed-today" };
}
