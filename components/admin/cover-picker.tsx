"use client";

import { useId } from "react";
import Image from "next/image";
import { Camera } from "lucide-react";
import { useTranslations } from "next-intl";
import { MAX_COVER_SIDE } from "@/lib/image/resize-photo";
import { useImageInput, type ImageInputOptions } from "./use-image-input";

/** Foto de portada (Figma 11:6657), con "Cambiar portada" sobre ella. */
export function CoverPicker({
  value,
  onChange,
  onBusyChange,
}: Pick<ImageInputOptions, "onChange" | "onBusyChange"> & { value: string }) {
  const t = useTranslations("admin.restaurant");
  const { ref, inputProps, failed, pick } = useImageInput({
    maxSide: MAX_COVER_SIDE,
    type: "image/jpeg",
    onChange,
    onBusyChange,
  });
  const id = useId();
  const titleId = `${id}-title`;
  const errorId = `${id}-error`;

  return (
    <div role="group" aria-labelledby={titleId} className="flex flex-col">
      <p id={titleId} className="mb-2 text-small text-text">
        {t("cover")}
      </p>
      <div className="relative h-36 overflow-hidden rounded-lg">
        {/* Decorativa: el título ya la nombra. */}
        <Image
          src={value}
          alt=""
          fill
          loading="eager"
          sizes="(min-width: 512px) 480px, 100vw"
          className="object-cover"
        />
        <button
          type="button"
          onClick={pick}
          aria-describedby={failed ? errorId : undefined}
          className="absolute right-2 bottom-2 flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-surface px-3 text-small text-primary focus-visible:outline-2 focus-visible:outline-primary"
        >
          <Camera aria-hidden="true" size={18} strokeWidth={1.6} absoluteStrokeWidth />
          {t("changeCover")}
        </button>
      </div>
      {/* La región ya está presente para que el error se anuncie. */}
      <p id={errorId} role="alert" className="mt-2 text-small font-normal text-error empty:mt-0">
        {failed ? t("imageError") : null}
      </p>
      <input ref={ref} {...inputProps} />
    </div>
  );
}
