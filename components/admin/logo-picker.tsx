"use client";

import { useId } from "react";
import { Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import { RestaurantSeal } from "@/components/menu/restaurant-seal";
import { MAX_LOGO_SIDE } from "@/lib/image/resize-photo";
import { useImageInput, type ImageInputOptions } from "./use-image-input";

/** Logo del restaurante (Figma 11:6647): el sello actual y "Cambiar logo". */
export function LogoPicker({
  value,
  monogram,
  onChange,
  onBusyChange,
}: Pick<ImageInputOptions, "onChange" | "onBusyChange"> & {
  /** "" = sin logo. */
  value: string;
  monogram: string;
}) {
  const t = useTranslations("admin.restaurant");
  const { ref, inputProps, failed, pick } = useImageInput({
    maxSide: MAX_LOGO_SIDE,
    // PNG: conserva la transparencia.
    type: "image/png",
    onChange,
    onBusyChange,
  });
  const id = useId();
  const titleId = `${id}-title`;
  const errorId = `${id}-error`;

  return (
    <div role="group" aria-labelledby={titleId} className="flex flex-col">
      <div className="flex items-center gap-4">
        <RestaurantSeal monogram={monogram} logo={value} className="size-16" mountainWidth={32} />
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
          <p id={titleId} className="text-small text-text">
            {t("logo")}
          </p>
          <button
            type="button"
            onClick={pick}
            aria-describedby={failed ? errorId : undefined}
            className="flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg text-left text-body font-semibold text-primary focus-visible:outline-2 focus-visible:outline-primary"
          >
            <Upload aria-hidden="true" size={18} strokeWidth={1.6} absoluteStrokeWidth />
            {t("changeLogo")}
          </button>
        </div>
      </div>
      {/* La región ya está presente para que el error se anuncie. */}
      <p id={errorId} role="alert" className="mt-2 text-small font-normal text-error empty:mt-0">
        {failed ? t("imageError") : null}
      </p>
      <input ref={ref} {...inputProps} />
    </div>
  );
}
