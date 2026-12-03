"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import {
  getMenuRepository,
  StorageFullError,
  type DayOfWeek,
  type MenuSnapshot,
  type Restaurant,
} from "@/lib/data";
import { useMenu } from "@/lib/data/use-menu";
import {
  draftFromRestaurant,
  draftToRestaurant,
  isSameRestaurantDraft,
  keepClosedHours,
  validateRestaurantDraft,
  type DayDraft,
  type RestaurantDraft,
  type RestaurantDraftError,
} from "@/lib/restaurant-draft";
import { CoverPicker } from "./cover-picker";
import { ErrorSummary } from "./error-summary";
import { LogoPicker } from "./logo-picker";
import { OpeningHoursEditor } from "./opening-hours-editor";
import { LogoutButton, PanelActionBar, useLeaveGuard, usePanelNotice } from "./panel-guard";

type ImageKey = "logo" | "coverImage";
/** Claves del borrador que se escriben como texto. */
type TextKey = Exclude<keyof RestaurantDraft, ImageKey | "hours">;

const errorKey = (error: RestaurantDraftError) =>
  error.field === "hours" ? `hours.${error.day}` : error.field;

/** Pantalla de datos del restaurante (Figma A7 11:6642). */
export function RestaurantForm({ initial }: { initial: MenuSnapshot }) {
  const [visit, setVisit] = useState(0);
  const restart = useCallback(() => setVisit((current) => current + 1), []);

  // Next conserva oculta la pantalla: se reinicia al ocultarse para que cada visita
  // parta de lo guardado.
  useLayoutEffect(() => restart, [restart]);

  return <RestaurantScreen key={visit} initial={initial} onDiscard={restart} />;
}

function RestaurantScreen({
  initial,
  onDiscard,
}: {
  initial: MenuSnapshot;
  onDiscard: () => void;
}) {
  const { menu, ready } = useMenu(initial);
  const { dismissNotice } = usePanelNotice();
  const t = useTranslations("admin.nav");
  const titleRef = useRef<HTMLHeadingElement>(null);
  // Al guardar desaparece el botón pulsado: el foco pasa al título para no perderse.
  const focusTitle = useCallback(() => titleRef.current?.focus({ preventScroll: true }), []);

  // Los avisos anteriores no pertenecen a esta pantalla.
  useLayoutEffect(() => dismissNotice(), [dismissNotice]);

  return (
    <main>
      {/* Cabecera (Figma 11:6643); no se desplaza con el formulario. */}
      <header className="sticky top-0 z-10 flex h-22 items-center bg-bg px-4 pt-4">
        <h1
          ref={titleRef}
          tabIndex={-1}
          className="rounded-lg font-display text-h1 text-text focus-visible:outline-2 focus-visible:outline-primary"
        >
          {t("restaurant")}
        </h1>
      </header>
      {/* Hasta leer el repositorio no se pinta: se partiría de los datos del seed. */}
      {ready && (
        <RestaurantFields restaurant={menu.restaurant} onDiscard={onDiscard} onSaved={focusTitle} />
      )}
    </main>
  );
}

function RestaurantFields({
  restaurant,
  onDiscard,
  onSaved,
}: {
  restaurant: Restaurant;
  onDiscard: () => void;
  onSaved: () => void;
}) {
  const { showNotice } = usePanelNotice();
  const t = useTranslations("admin.restaurant");
  const tForm = useTranslations("admin.form");
  /** Lo guardado: al abrir la pantalla y tras cada guardado. */
  const [savedDraft, setSavedDraft] = useState(() => draftFromRestaurant(restaurant));
  const [draft, setDraft] = useState(savedDraft);
  /** Errores del último intento de guardar. */
  const [flagged, setFlagged] = useState<string[]>([]);
  const summaryRef = useRef<HTMLDivElement>(null);
  const savingRef = useRef(false);
  /** Imágenes a medio procesar: no se puede guardar, iría la anterior. */
  const [processing, setProcessing] = useState<Record<ImageKey, boolean>>({
    logo: false,
    coverImage: false,
  });
  const busy = processing.logo || processing.coverImage;
  // Una imagen a medio procesar también se perdería.
  const unsaved = busy || !isSameRestaurantDraft(draft, savedDraft);
  useLeaveGuard(unsaved, onDiscard);
  /** Cuenta los intentos fallidos, para llevar al resumen en cada uno. */
  const [attempt, setAttempt] = useState(0);

  // Cada mensaje desaparece en cuanto su campo se corrige.
  const invalid = validateRestaurantDraft(draft);
  const errors = invalid.filter((error) => flagged.includes(errorKey(error)));

  const message = (error: RestaurantDraftError) =>
    error.field === "hours"
      ? t(error.reason === "order" ? "errors.hoursOrder" : "errors.hoursIncomplete", {
          day: t(`days.${error.day}`),
        })
      : t(`errors.${error.field}`);

  // El resumen está arriba y "Guardar" abajo: sin esto podría quedar fuera de la vista.
  useEffect(() => {
    if (attempt === 0) return;
    window.scrollTo({ top: 0 });
    summaryRef.current?.focus({ preventScroll: true });
  }, [attempt]);

  /** Propiedades comunes de un campo de texto ligado al borrador. */
  const field = (key: TextKey, label: string) => {
    const error = errors.find((candidate) => candidate.field === key);
    return {
      label,
      name: key,
      error: error && message(error),
      value: draft[key],
      onChange: (event: { target: { value: string } }) => {
        const { value } = event.target;
        setDraft((current) => ({ ...current, [key]: value }));
      },
    };
  };

  const dayError = (day: DayOfWeek) => {
    const error = errors.find((candidate) => candidate.field === "hours" && candidate.day === day);
    return error && message(error);
  };

  const updateDay = (day: DayOfWeek, changes: Partial<DayDraft>) =>
    setDraft((current) => ({
      ...current,
      hours: { ...current.hours, [day]: { ...current.hours[day], ...changes } },
    }));

  /** Propiedades comunes de un selector de imagen ligado al borrador. */
  const picker = (key: ImageKey) => ({
    value: draft[key],
    onChange: (image: string) => setDraft((current) => ({ ...current, [key]: image })),
    onBusyChange: (value: boolean) => setProcessing((current) => ({ ...current, [key]: value })),
  });

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (savingRef.current || busy) return;
    setFlagged(invalid.map(errorKey));
    if (invalid.length > 0) {
      setAttempt((current) => current + 1);
      return;
    }
    savingRef.current = true;
    const saved = draftToRestaurant(draft, restaurant);
    try {
      await getMenuRepository().saveRestaurant(saved);
      // Los campos muestran lo guardado: sin espacios sobrantes y con el número normalizado.
      const next = draftFromRestaurant(saved);
      setSavedDraft(next);
      setDraft((current) => keepClosedHours(next, current));
      showNotice("saved");
      onSaved();
    } catch (error) {
      // Se conserva lo escrito.
      showNotice(error instanceof StorageFullError ? "storageFull" : "saveError");
    } finally {
      savingRef.current = false;
    }
  }

  return (
    // `noValidate`: los errores se muestran con el diseño del panel.
    // El margen inferior, haya o no acción fija, deja el final de la pantalla por encima de
    // ella y del aviso: así nada salta cuando aparece.
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5 px-4 pt-2 pb-37">
      <ErrorSummary
        ref={summaryRef}
        errors={errors.map((error) => ({ key: errorKey(error), message: message(error) }))}
      />
      <LogoPicker {...picker("logo")} monogram={restaurant.monogram} />
      <CoverPicker {...picker("coverImage")} />
      <TextField {...field("name", t("name"))} autoComplete="off" aria-required />
      <TextField {...field("typeEs", t("typeEs"))} lang="es" autoComplete="off" />
      <TextField {...field("typeEn", t("typeEn"))} lang="en" autoComplete="off" />
      <TextField {...field("address", t("address"))} autoComplete="off" />
      <OpeningHoursEditor hours={draft.hours} errorFor={dayError} onChange={updateDay} />
      <TextField
        {...field("whatsappPhone", t("whatsapp"))}
        type="tel"
        autoComplete="off"
        placeholder={t("whatsappPlaceholder")}
      />
      <TextField
        {...field("reviewUrl", t("reviewUrl"))}
        type="url"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        placeholder={t("reviewUrlPlaceholder")}
      />
      <TextField {...field("taxNoteEs", t("taxNoteEs"))} lang="es" autoComplete="off" />
      <TextField {...field("taxNoteEn", t("taxNoteEn"))} lang="en" autoComplete="off" />
      <div className="pt-3">
        <LogoutButton />
      </div>
      <PanelActionBar visible={unsaved}>
        <Button type="submit" disabled={busy}>
          {tForm("save")}
        </Button>
      </PanelActionBar>
    </form>
  );
}
