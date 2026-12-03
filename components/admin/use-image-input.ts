import { useRef, useState, type ChangeEvent, type ComponentProps } from "react";
import { PHOTO_TYPES, resizeImage } from "@/lib/image/resize-photo";

export interface ImageInputOptions {
  maxSide: number;
  type: "image/jpeg" | "image/png";
  onChange: (image: string) => void;
  /** `true` mientras se procesa la imagen elegida. */
  onBusyChange: (busy: boolean) => void;
}

/** Selector de archivo oculto que reduce la imagen elegida. */
export function useImageInput({ maxSide, type, onChange, onBusyChange }: ImageInputOptions) {
  const ref = useRef<HTMLInputElement>(null);
  /** Número de la última imagen elegida: solo esa cuenta. */
  const latestRef = useRef(0);
  const [failed, setFailed] = useState(false);

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    // Permite volver a elegir el mismo archivo.
    input.value = "";
    if (!file) return;

    const request = ++latestRef.current;
    setFailed(false);
    onBusyChange(true);
    const image = await resizeImage(file, { maxSide, type }).catch(() => null);
    if (request !== latestRef.current) return;
    onBusyChange(false);
    // Si falla, se conserva la imagen anterior.
    if (image) onChange(image);
    else setFailed(true);
  }

  const inputProps: ComponentProps<"input"> = {
    type: "file",
    accept: PHOTO_TYPES.join(","),
    onChange: handleChange,
    hidden: true,
  };

  return { ref, inputProps, failed, pick: () => ref.current?.click() };
}
