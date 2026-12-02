"use client";

import { useId, useRef, useState, type ChangeEvent } from "react";
import Image from "next/image";
import { ImagePlus } from "lucide-react";
import { useTranslations } from "next-intl";
import { PHOTO_TYPES, resizePhoto } from "@/lib/image/resize-photo";

/** Foto del plato: vacía (Figma A4 11:6301) o con foto (Figma A3 11:6177). */
export function PhotoPicker({
  value,
  onChange,
  onBusyChange,
}: {
  /** "" = sin foto. */
  value: string;
  onChange: (image: string) => void;
  /** `true` mientras se procesa la foto elegida. */
  onBusyChange: (busy: boolean) => void;
}) {
  const t = useTranslations("admin.form");
  const inputRef = useRef<HTMLInputElement>(null);
  /** Número de la última foto elegida: solo esa cuenta. */
  const latestRef = useRef(0);
  const [failed, setFailed] = useState(false);
  const id = useId();
  const titleId = `${id}-title`;
  const formatsId = `${id}-formats`;
  const errorId = `${id}-error`;
  const describedBy = failed ? `${errorId} ${formatsId}` : formatsId;
  const pick = () => inputRef.current?.click();

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    // Permite volver a elegir el mismo archivo.
    input.value = "";
    if (!file) return;

    const request = ++latestRef.current;
    setFailed(false);
    onBusyChange(true);
    const image = await resizePhoto(file).catch(() => null);
    if (request !== latestRef.current) return;
    onBusyChange(false);
    // Si falla, se conserva la foto anterior.
    if (image) onChange(image);
    else setFailed(true);
  }

  return (
    <div role="group" aria-labelledby={titleId} className="flex flex-col gap-2.5">
      <div className="flex items-center gap-4">
        {value ? (
          // Decorativa: el título de al lado ya la nombra.
          <Image
            src={value}
            alt=""
            width={160}
            height={160}
            className="size-40 shrink-0 rounded-lg object-cover"
          />
        ) : (
          <button
            type="button"
            onClick={pick}
            aria-describedby={describedBy}
            className="flex size-28 shrink-0 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-surface text-small text-primary focus-visible:outline-2 focus-visible:outline-primary"
          >
            <ImagePlus aria-hidden="true" size={26} strokeWidth={1.6} absoluteStrokeWidth />
            {t("uploadPhoto")}
          </button>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          <p id={titleId} className="text-small text-text">
            {t("photo")}
          </p>
          {value ? (
            <button
              type="button"
              onClick={pick}
              aria-describedby={describedBy}
              className="min-h-12 w-full cursor-pointer rounded-lg border border-primary bg-surface px-2 py-2 text-body font-semibold text-primary focus-visible:outline-2 focus-visible:outline-primary"
            >
              {t("changePhoto")}
            </button>
          ) : (
            <p className="text-small font-normal text-text-secondary">{t("photoHelp")}</p>
          )}
        </div>
      </div>
      <p id={formatsId} className="text-small font-normal text-text-secondary">
        {t("photoFormats")}
      </p>
      {/* La región ya está presente para que el error se anuncie. */}
      <p id={errorId} role="alert" className="text-small font-normal text-error empty:-mt-2.5">
        {failed ? t("photoError") : null}
      </p>
      <input
        ref={inputRef}
        type="file"
        accept={PHOTO_TYPES.join(",")}
        onChange={handleChange}
        hidden
      />
    </div>
  );
}
