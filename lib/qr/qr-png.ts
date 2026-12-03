import { QUIET_ZONE } from "./qr-matrix";

export const QR_PNG_SIZE = 1024;

/** Lado en px del QR en pantalla, margen incluido: las medidas del sello se dan a esa escala. */
const SCREEN_SIZE = 246;
const MOUNTAIN = "/icons/brand/mountain.svg";

type Seal = { logo?: string; monogram: string };

/** PNG del QR con el sello en el centro. Falla si el logo no carga. Solo en el navegador. */
export async function renderQrPng(matrix: boolean[][], seal: Seal): Promise<Blob> {
  const [image] = await Promise.all([loadImage(seal.logo || MOUNTAIN), document.fonts.ready]);

  const canvas = document.createElement("canvas");
  canvas.width = QR_PNG_SIZE;
  canvas.height = QR_PNG_SIZE;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not available");

  context.fillStyle = token("--color-surface");
  context.fillRect(0, 0, QR_PNG_SIZE, QR_PNG_SIZE);

  // Módulos de píxeles enteros, para que no salgan líneas entre ellos; lo que sobra es margen.
  const side = matrix.length + QUIET_ZONE * 2;
  const cell = Math.floor(QR_PNG_SIZE / side);
  const start = Math.floor((QR_PNG_SIZE - cell * matrix.length) / 2);
  context.fillStyle = token("--color-text");
  matrix.forEach((row, y) =>
    row.forEach((dark, x) => {
      if (dark) context.fillRect(start + x * cell, start + y * cell, cell, cell);
    }),
  );

  // Desde aquí, en píxeles de pantalla y con el origen en el centro.
  context.translate(QR_PNG_SIZE / 2, QR_PNG_SIZE / 2);
  context.scale((cell * side) / SCREEN_SIZE, (cell * side) / SCREEN_SIZE);
  context.imageSmoothingQuality = "high";
  drawSeal(context, image, seal);

  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Image could not be encoded"))),
      "image/png",
    ),
  );
}

/** El mismo sello que `RestaurantSeal` dentro de `MenuQr` (Figma 11:6709). */
function drawSeal(context: CanvasRenderingContext2D, image: HTMLImageElement, seal: Seal) {
  fillCircle(context, 18, token("--color-surface"));
  fillCircle(context, 14, token(seal.logo ? "--color-surface" : "--color-bg"));
  context.strokeStyle = token("--color-border");
  context.lineWidth = 1;
  context.beginPath();
  context.arc(0, 0, 13.5, 0, Math.PI * 2);
  context.stroke();

  if (seal.logo) {
    // Entero en una caja del 70 % del interior del círculo, sin deformarse.
    const box = 26 * 0.7;
    const scale = box / Math.max(image.naturalWidth, image.naturalHeight);
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    context.drawImage(image, -width / 2, -height / 2, width, height);
    return;
  }

  context.drawImage(image, -7, -12.88, 14, 11.76);
  context.fillStyle = token("--color-text");
  context.font = `600 10px ${getComputedStyle(document.body).fontFamily}`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(seal.monogram, 0, 6.9);
}

function fillCircle(context: CanvasRenderingContext2D, radius: number, color: string) {
  context.fillStyle = color;
  context.beginPath();
  context.arc(0, 0, radius, 0, Math.PI * 2);
  context.fill();
}

/** Valor de un token del tema. */
function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name);
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}
