"use client";

import { createContext, use, useEffect, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import { getAuthRepository } from "@/lib/auth";
import { useSession } from "@/lib/auth/use-session";
import { BottomNav } from "./bottom-nav";

const SignOutContext = createContext<(() => Promise<void>) | null>(null);

/**
 * Armazón del panel: solo con sesión pinta la pantalla y la barra inferior. Mientras se
 * comprueba no se ve nada, y sin sesión se va al login.
 */
export function PanelGuard({
  restaurantId,
  slug,
  children,
}: {
  restaurantId: string;
  slug: string;
  children: ReactNode;
}) {
  const { status } = useSession(restaurantId);
  const router = useRouter();
  const loginPath = `/${slug}/admin/login`;

  useEffect(() => {
    if (status === "anonymous") router.replace(loginPath);
  }, [status, router, loginPath]);

  if (status !== "authenticated") return null;

  const signOut = async () => {
    await getAuthRepository().signOut(restaurantId);
    // `replace`: Atrás no vuelve a la pantalla desde la que se cerró la sesión.
    router.replace(loginPath);
  };

  return (
    <SignOutContext value={signOut}>
      {/* El margen inferior deja el final de cada pantalla por encima de la barra. */}
      <div className="mx-auto w-full max-w-lg flex-1 pb-20">{children}</div>
      <BottomNav slug={slug} />
    </SignOutContext>
  );
}

/** Botón "Cerrar sesión"; solo se puede usar dentro de `PanelGuard`. */
export function LogoutButton() {
  const signOut = use(SignOutContext);
  const t = useTranslations("admin");
  if (!signOut) throw new Error("LogoutButton must be rendered inside PanelGuard");

  return (
    <Button variant="secondary" onClick={() => void signOut()}>
      {t("logout")}
    </Button>
  );
}
