"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";
import { Checkbox } from "@/components/ui/checkbox";
import { controlClassName } from "@/components/ui/text-field";
import type { DayOfWeek } from "@/lib/data";
import { DAYS, type DayDraft } from "@/lib/restaurant-draft";

type ChangeDay = (day: DayOfWeek, changes: Partial<DayDraft>) => void;

/** Horario por día, en lugar del campo de texto de Figma (15:3616). Una franja por día. */
export function OpeningHoursEditor({
  hours,
  errorFor,
  onChange,
}: {
  hours: Record<DayOfWeek, DayDraft>;
  errorFor: (day: DayOfWeek) => string | undefined;
  onChange: ChangeDay;
}) {
  const t = useTranslations("admin.restaurant");

  return (
    <fieldset className="min-w-0">
      <legend className="text-small text-text">{t("hours")}</legend>
      {/* Sin caja alrededor: a 320 px las dos horas necesitan todo el ancho. */}
      <div className="flex flex-col divide-y divide-border border-b border-border">
        {DAYS.map((day) => (
          <DayRow
            key={day}
            day={day}
            value={hours[day]}
            error={errorFor(day)}
            onChange={onChange}
          />
        ))}
      </div>
    </fieldset>
  );
}

function DayRow({
  day,
  value,
  error,
  onChange,
}: {
  day: DayOfWeek;
  value: DayDraft;
  error?: string;
  onChange: ChangeDay;
}) {
  const t = useTranslations("admin.restaurant");
  const id = useId();
  const errorId = `${id}-error`;
  const dayName = t(`days.${day}`);

  const time = (key: "open" | "close", label: string) => (
    <label className="flex min-w-0 flex-col gap-1 text-small font-normal text-text-secondary">
      {label}
      <input
        type="time"
        name={`${day}.${key}`}
        // El texto visible primero, y el día para distinguir las siete filas.
        aria-label={`${label}, ${dayName}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        disabled={value.closed}
        value={value[key]}
        onChange={(event) => onChange(day, { [key]: event.target.value })}
        // `appearance-none`: sin él, iOS no respeta el ancho ni la alineación.
        className={`h-12 min-w-0 appearance-none disabled:opacity-50 ${controlClassName(Boolean(error))}`}
      />
    </label>
  );

  return (
    <div role="group" aria-labelledby={`${id}-day`} className="flex flex-col gap-1 pt-1 pb-3">
      <div className="flex items-center justify-between gap-3">
        <p id={`${id}-day`} className="min-w-0 text-body font-semibold text-text">
          {dayName}
        </p>
        <Checkbox
          name={`${day}.closed`}
          label={t("closed")}
          aria-label={`${t("closed")}, ${dayName}`}
          checked={value.closed}
          onChange={(event) => onChange(day, { closed: event.target.checked })}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        {time("open", t("opens"))}
        {time("close", t("closes"))}
      </div>
      {error && (
        <p id={errorId} className="text-small font-normal text-error">
          {error}
        </p>
      )}
    </div>
  );
}
