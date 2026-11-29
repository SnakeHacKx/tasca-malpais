import type { ReactNode } from "react";

const TONES = {
  secondary: "bg-secondary text-surface",
  neutral: "bg-border text-text",
} as const;

/** Etiqueta en forma de píldora (Figma 15:3880 "Recomendado", 15:3906 "Agotado"). */
export function Badge({
  tone,
  children,
}: {
  tone: keyof typeof TONES;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex justify-center rounded-full px-2 py-1 text-caption ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}
