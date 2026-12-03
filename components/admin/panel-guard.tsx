"use client";

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Toast } from "@/components/ui/toast";
import { usePathname, useRouter } from "@/i18n/navigation";
import { getAuthRepository } from "@/lib/auth";
import { useSession } from "@/lib/auth/use-session";
import { BottomNav, type GuardNavigation } from "./bottom-nav";

const NOTICE_MS = 3000;

/** Tono y texto, dentro de `admin`, de cada aviso. */
const NOTICES = {
  saved: { tone: "success", message: "dishes.saved" },
  deleted: { tone: "success", message: "dishes.deleted" },
  categoryDeleted: { tone: "success", message: "dishes.categoryDeleted" },
  saveError: { tone: "error", message: "dishes.saveError" },
  storageFull: { tone: "error", message: "dishes.storageFull" },
  qrDownloadError: { tone: "error", message: "qr.downloadError" },
} as const;

export type NoticeKey = keyof typeof NOTICES;

interface NoticeApi {
  notice: { key: NoticeKey } | null;
  showNotice: (key: NoticeKey) => void;
  dismissNotice: () => void;
}

interface LeaveGuardApi {
  /** Registra que hay cambios sin guardar; devuelve la función que lo retira. */
  holdChanges: (onDiscard?: () => void) => () => void;
  guardNavigation: GuardNavigation;
}

const SignOutContext = createContext<(() => Promise<void>) | null>(null);
const NoticeContext = createContext<NoticeApi | null>(null);
const LeaveGuardContext = createContext<LeaveGuardApi | null>(null);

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
  const { leaveGuard, pending, cancelLeave, confirmLeave } = useLeaveGuardState();
  const tDialog = useTranslations("admin.dialog");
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
        <LeaveGuardContext value={leaveGuard}>
          {/* El margen inferior deja el final de cada pantalla por encima de la barra. */}
          <div className="mx-auto w-full max-w-lg flex-1 pb-20">{children}</div>
          <BottomNav slug={slug} guardNavigation={leaveGuard.guardNavigation} />
          <ConfirmDialog
            open={pending !== null}
            title={tDialog("discardTitle")}
            message={tDialog("discardMessage")}
            cancelLabel={tDialog("keepEditing")}
            confirmLabel={tDialog("discard")}
            onCancel={cancelLeave}
            onConfirm={confirmLeave}
          />
        </LeaveGuardContext>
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
  const t = useTranslations("admin");

  return (
    <div role="status" className="pointer-events-none absolute inset-x-0 bottom-full px-4">
      {notice && <Toast tone={NOTICES[notice.key].tone}>{t(NOTICES[notice.key].message)}</Toast>}
    </div>
  );
}

/** Salir de una pantalla con cambios sin guardar, desde un enlace, pide confirmación. */
function useLeaveGuardState() {
  const router = useRouter();
  const pathname = usePathname();
  const unsavedRef = useRef(false);
  const discardRef = useRef<(() => void) | undefined>(undefined);
  /** Destino que espera confirmación. */
  const [pending, setPending] = useState<{ href: string; replace: boolean } | null>(null);

  const holdChanges = useCallback((onDiscard?: () => void) => {
    unsavedRef.current = true;
    discardRef.current = onDiscard;
    return () => {
      unsavedRef.current = false;
      discardRef.current = undefined;
      // Si la pantalla se va por otro camino, como el botón Atrás, ya no hay qué preguntar.
      setPending(null);
    };
  }, []);

  const guardNavigation = useCallback<GuardNavigation>(
    (href, replace = false) =>
      (event) => {
        if (!unsavedRef.current) return;
        event.preventDefault();
        setPending({ href, replace });
      },
    [],
  );

  const leaveGuard = useMemo(
    () => ({ holdChanges, guardNavigation }),
    [holdChanges, guardNavigation],
  );

  function confirmLeave() {
    if (!pending) return;
    setPending(null);
    // La pestaña de la pantalla actual no lleva a otro sitio: hay que descartar aquí.
    if (pending.href === pathname) discardRef.current?.();
    else if (pending.replace) router.replace(pending.href);
    else router.push(pending.href);
  }

  return { leaveGuard, pending, cancelLeave: () => setPending(null), confirmLeave };
}

/**
 * Mientras `unsaved` sea `true`, los enlaces con `guardNavigation` preguntan antes de
 * salir. `onDiscard`, que debe ser estable, descarta los cambios cuando el destino es la
 * propia pantalla. Solo se puede usar dentro de `PanelGuard`.
 */
export function useLeaveGuard(unsaved = false, onDiscard?: () => void): GuardNavigation {
  const guard = use(LeaveGuardContext);
  if (!guard) throw new Error("useLeaveGuard must be used inside PanelGuard");
  const { holdChanges, guardNavigation } = guard;

  // Efecto de maquetación: se retira en cuanto Next oculta la pantalla.
  useLayoutEffect(() => {
    if (unsaved) return holdChanges(onDiscard);
  }, [unsaved, holdChanges, onDiscard]);

  return guardNavigation;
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
