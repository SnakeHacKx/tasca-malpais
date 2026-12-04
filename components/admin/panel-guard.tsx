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
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Toast } from "@/components/ui/toast";
import { usePathname, useRouter } from "@/i18n/navigation";
import { getAuthRepository } from "@/lib/auth";
import { useSession } from "@/lib/auth/use-session";
import type { Locale, MenuSnapshot } from "@/lib/data";
import { useMenu } from "@/lib/data/use-menu";
import { adminTitle } from "@/lib/document-title";
import { useDocumentTitle } from "@/lib/use-document-title";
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
  initial,
  children,
}: {
  initial: MenuSnapshot;
  children: ReactNode;
}) {
  const { id: restaurantId, slug } = initial.restaurant;
  const { status } = useSession(restaurantId);
  const router = useRouter();
  const notices = useNoticeState();
  usePanelTitle(initial, notices.notice);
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

/** Título de la pestaña con el nombre guardado del restaurante. */
function usePanelTitle(initial: MenuSnapshot, notice: NoticeApi["notice"]) {
  const { menu, reload } = useMenu(initial);
  const pathname = usePathname();
  // El layout solo deja pasar los idiomas de `routing.locales`.
  const locale = useLocale() as Locale;

  // El armazón no se desmonta entre pantallas: se relee al cambiar de una a otra y tras
  // cada aviso, que es cuando se ha podido guardar otro nombre.
  useEffect(() => {
    reload().catch(() => {});
  }, [reload, pathname, notice]);

  useDocumentTitle(adminTitle(menu.restaurant.name, locale));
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

/**
 * Acción fija de un formulario (Figma 11:6267 y 11:6684), justo encima de la barra
 * inferior. Solo existe mientras `visible`; el aviso flota encima de ella o, sin ella,
 * sobre la barra inferior.
 */
export function PanelActionBar({ visible, children }: { visible: boolean; children: ReactNode }) {
  return (
    <div
      className={`fixed inset-x-0 z-20 mx-auto w-full max-w-lg ${visible ? "bottom-20" : "bottom-23"}`}
    >
      <PanelNotice />
      {visible && (
        <div className="border-t border-border bg-bg px-4 py-2 transition-[opacity,translate] duration-200 motion-reduce:transition-none starting:translate-y-4 starting:opacity-0">
          {children}
        </div>
      )}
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
