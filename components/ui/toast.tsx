import type { ReactNode } from "react";
import Image from "next/image";
import { CircleAlert } from "lucide-react";

/**
 * Aviso breve (Figma A9 11:6884; la variante de error no está en Figma). Quien lo usa lo
 * monta dentro de una región `status` ya presente, para que se anuncie.
 */
export function Toast({ tone, children }: { tone: "success" | "error"; children: ReactNode }) {
  return (
    <p
      className={`flex min-h-11 items-center gap-2.5 rounded-lg px-3.5 py-2 text-small text-surface ${
        tone === "success" ? "bg-success" : "bg-error"
      }`}
    >
      {tone === "success" ? (
        // El trazo de Figma no coincide con el `circle-check` actual de lucide.
        <Image src="/icons/ui/circle-check.svg" alt="" width={20} height={20} loading="eager" />
      ) : (
        <CircleAlert
          aria-hidden="true"
          size={20}
          strokeWidth={1.6}
          absoluteStrokeWidth
          className="shrink-0"
        />
      )}
      {children}
    </p>
  );
}
