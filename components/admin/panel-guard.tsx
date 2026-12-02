"use client";

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { getAuthRepository } from "@/lib/auth";
import { useSession } from "@/lib/auth/use-session";
import { BottomNav } from "./bottom-nav";

const NOTICE_MS = 3000;

const NOTICE_TONES = {
  saved: "success",
  deleted: "success",
  saveError: "error",
  storageFull: "error",
} as const;

/** Clave del texto del aviso, en `admin.dishes`. */
export type NoticeKey = keyof typeof NOTICE_TONES;

interface NoticeApi {
  notice: { key: NoticeKey } | null;
  showNotice: (key: NoticeKey) => void;
  dismissNotice: () => void;
}

const SignOutContext = createContext<(() => Promise<void>) | null>(null);
const NoticeContext = createContext<NoticeApi | null>(null);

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
  const notices = useNoticeState();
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
      <NoticeContext value={notices}>
        {/* El margen inferior deja el final de cada pantalla por encima de la barra. */}
        <div className="mx-auto w-full max-w-lg flex-1 pb-20">{children}</div>
        <BottomNav slug={slug} />
      </NoticeContext>
    </SignOutContext>
  );
}

/** El aviso vive en el armazón para sobrevivir al paso de una pantalla a otra. */
function useNoticeState(): NoticeApi {
  // Un objeto nuevo en cada aviso: así el plazo vuelve a empezar aunque el texto se repita.
  const [notice, setNotice] = useState<NoticeApi["notice"]>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  // Next conserva oculto el panel: al volver no debe reaparecer un aviso antiguo.
  useLayoutEffect(() => () => setNotice(null), []);

  const showNotice = useCallback((key: NoticeKey) => setNotice({ key }), []);
  const dismissNotice = useCallback(() => setNotice(null), []);

  return { notice, showNotice, dismissNotice };
}

/** Avisos del panel; solo se puede usar dentro de `PanelGuard`. */
export function usePanelNotice(): NoticeApi {
  const notices = use(NoticeContext);
  if (!notices) throw new Error("usePanelNotice must be used inside PanelGuard");
  return notices;
}

/**
 * Aviso flotante. Va dentro de la barra de acción fija de cada pantalla y se coloca encima
 * sin moverla; los toques lo atraviesan.
 */
export function PanelNotice() {
  const { notice } = usePanelNotice();
  const t = useTranslations("admin.dishes");

  return (
    <div role="status" className="pointer-events-none absolute inset-x-0 bottom-full px-4">
      {notice && <Toast tone={NOTICE_TONES[notice.key]}>{t(notice.key)}</Toast>}
    </div>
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
