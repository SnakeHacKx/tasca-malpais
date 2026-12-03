"use client";

import { useLayoutEffect, useMemo, useSyncExternalStore } from "react";
import { Download } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { MenuSnapshot, Restaurant } from "@/lib/data";
import { useMenu } from "@/lib/data/use-menu";
import { isLocalOrigin, menuUrl, resolveSiteOrigin } from "@/lib/qr/menu-url";
import { qrMatrix } from "@/lib/qr/qr-matrix";
import { MenuQr } from "./menu-qr";
import { usePanelNotice } from "./panel-guard";

// El origen no cambia mientras la página está abierta.
const subscribe = () => () => {};
const getOrigin = () =>
  resolveSiteOrigin(process.env.NEXT_PUBLIC_SITE_URL, window.location.origin);
// En el prerender no se sabe desde qué dirección se abrirá el panel.
const getServerOrigin = () => null;

/** Código QR de la carta en el panel (Figma A8 11:6701). */
export function QrScreen({ initial }: { initial: MenuSnapshot }) {
  const { menu, ready } = useMenu(initial);
  const origin = useSyncExternalStore(subscribe, getOrigin, getServerOrigin);
  const { dismissNotice } = usePanelNotice();
  const t = useTranslations("admin.qr");

  // Los avisos anteriores no pertenecen a esta pantalla.
  useLayoutEffect(() => dismissNotice(), [dismissNotice]);

  return (
    <main>
      {/* Cabecera de pantalla del panel (Figma 11:6702). */}
      <header className="flex h-22 items-center px-4 pt-4">
        <h1 className="font-display text-h1 text-text">{t("title")}</h1>
      </header>
      {/* Hasta leer el repositorio no se pinta: el sello sería el del seed. */}
      {ready && origin && <QrContent restaurant={menu.restaurant} origin={origin} />}
    </main>
  );
}

function QrContent({ restaurant, origin }: { restaurant: Restaurant; origin: string }) {
  const t = useTranslations("admin.qr");
  const url = menuUrl(origin, restaurant.slug);
  const matrix = useMemo(() => qrMatrix(url), [url]);

  return (
    <div className="flex flex-col gap-6 px-4 pt-4 pb-6">
      <p className="text-body text-text-secondary">{t("intro")}</p>
      {/* Tarjeta QR (Figma 11:6706). */}
      <div className="flex flex-col items-center gap-4 rounded-xl bg-surface px-4 py-6">
        <MenuQr
          matrix={matrix}
          label={t("qrLabel", { name: restaurant.name })}
          monogram={restaurant.monogram}
          logo={restaurant.logo}
        />
        <div className="flex w-full flex-col items-center gap-1.5 text-center">
          <p className="text-small text-text-secondary">{t("urlLabel")}</p>
          <a
            href={url}
            target="_blank"
            rel="noopener"
            className="-my-2.75 max-w-full py-2.75 text-body wrap-anywhere text-text"
          >
            {url}
          </a>
        </div>
      </div>
      {isLocalOrigin(origin) && (
        <p className="text-small wrap-anywhere text-error">{t("localWarning")}</p>
      )}
      <div className="flex flex-col gap-3.5">
        <Button>
          <Download aria-hidden="true" size={20} />
          {t("download")}
        </Button>
        <p className="text-center text-small font-normal text-text-secondary">{t("printHint")}</p>
      </div>
    </div>
  );
}
