export const MAX_PHOTO_SIDE = 1000;

/** Formatos admitidos. Con esta lista en `accept`, iOS convierte las fotos HEIC. */
export const PHOTO_TYPES: readonly string[] = ["image/jpeg", "image/png", "image/webp"];

const JPEG_QUALITY = 0.8;

/**
 * Data URL JPEG con el lado mayor de `MAX_PHOTO_SIDE` como máximo, sin ampliar.
 * Se rechaza si el formato no se admite o no se puede leer. Solo funciona en el navegador.
 */
export async function resizePhoto(file: File): Promise<string> {
  if (!PHOTO_TYPES.includes(file.type)) throw new Error(`Unsupported photo type: ${file.type}`);

  const url = URL.createObjectURL(file);
  try {
    // Con un `<img>` el navegador aplica la orientación EXIF de las fotos del móvil.
    const image = new Image();
    image.src = url;
    await image.decode();

    const scale = Math.min(1, MAX_PHOTO_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));

    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is not available");
    // JPEG no tiene transparencia: las zonas transparentes quedan en blanco.
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const data = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
    // Un lienzo que no se puede exportar devuelve "data:,".
    if (!data.startsWith("data:image/jpeg")) throw new Error("Photo could not be encoded");
    return data;
  } finally {
    URL.revokeObjectURL(url);
  }
}
