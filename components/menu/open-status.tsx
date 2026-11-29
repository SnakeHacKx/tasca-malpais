"use client";

import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import type { Restaurant } from "@/lib/data";
import { getOpenStatus, type OpenStatus as Status } from "@/lib/hours";

const MINUTE = 60_000;

/** Avisa cada 60 s para volver a leer la hora. */
function subscribe(onChange: () => void) {
  const id = setInterval(onChange, MINUTE);
  return () => clearInterval(id);
}

const getMinute = () => Math.floor(Date.now() / MINUTE);
// Ni el prerender ni el primer render cliente conocen la hora.
const getServerMinute = () => null;

/** Línea de horario de la portada (Figma 8:5122). Se calcula en el cliente, tras montar. */
export function OpenStatus({
  openingHours,
  timezone,
}: Pick<Restaurant, "openingHours" | "timezone">) {
  const t = useTranslations("menu.hours");
  const minute = useSyncExternalStore(subscribe, getMinute, getServerMinute);
  const status =
    minute === null ? null : getOpenStatus(openingHours, timezone, new Date(minute * MINUTE));

  const text = (value: Status) => {
    switch (value.state) {
      case "open":
        return t("open", { open: value.range.open, close: value.range.close });
      case "opens-later":
        return t("opensLater", { time: value.opensAt });
      case "closed-today":
        return t("closedToday");
    }
  };

  return (
    // Altura fija para que la línea no desplace nada al aparecer.
    <div className="flex h-4 items-center gap-2">
      {status && (
        <>
          <span
            aria-hidden="true"
            className={`size-1 rounded-full ${status.state === "open" ? "bg-accent" : "bg-muted"}`}
          />
          <p className="text-caption text-surface">{text(status)}</p>
        </>
      )}
    </div>
  );
}
