"use client";

import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, CircleAlert, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SelectField } from "@/components/ui/select-field";
import { TextArea } from "@/components/ui/text-area";
import { TextField } from "@/components/ui/text-field";
import { Link, useRouter } from "@/i18n/navigation";
import {
  ALLERGENS,
  getMenuRepository,
  localizedText,
  StorageFullError,
  type AllergenId,
  type Dish,
  type Locale,
  type MenuSnapshot,
} from "@/lib/data";
import { useMenu } from "@/lib/data/use-menu";
import {
  draftFromDish,
  draftToDish,
  emptyDraft,
  isSameDraft,
  validateDraft,
  type DishDraft,
  type DishDraftField,
} from "@/lib/dish-draft";
import { PanelNotice, useLeaveGuard, usePanelNotice } from "./panel-guard";
import { PhotoPicker } from "./photo-picker";

type Props = { initial: MenuSnapshot; dishId?: string };

/** Pantalla de crear o editar un plato (Figma A3 11:6170). Sin `dishId` es un plato nuevo. */
export function DishForm(props: Props) {
  const [visit, setVisit] = useState(0);

  // Next conserva oculta la pantalla: se reinicia al ocultarse para que cada visita
  // parta de lo guardado.
  useLayoutEffect(() => () => setVisit((current) => current + 1), []);

  return <DishScreen key={visit} {...props} />;
}

function DishScreen({ initial, dishId }: Props) {
  const { menu, ready } = useMenu(initial);
  const router = useRouter();
  const { dismissNotice } = usePanelNotice();
  const guardNavigation = useLeaveGuard();
  const t = useTranslations("admin.form");
  const listPath = `/${menu.restaurant.slug}/admin/platos`;
  const dish = menu.dishes.find((candidate) => candidate.id === dishId);
  const missing = ready && dishId !== undefined && !dish;

  // Los avisos anteriores no pertenecen a este formulario.
  useLayoutEffect(() => dismissNotice(), [dismissNotice]);

  useEffect(() => {
    if (missing) router.replace(listPath);
  }, [missing, router, listPath]);

  if (missing) return null;

  return (
    <main>
      {/* Cabecera del formulario (Figma 11:6171); no se desplaza con él. */}
      <header className="sticky top-0 z-10 flex h-22 items-center gap-2 bg-bg px-4 pt-4">
        {/* `replace`: Atrás no vuelve al formulario. El margen deja el título donde está en Figma. */}
        <Link
          href={listPath}
          replace
          onNavigate={guardNavigation(listPath, true)}
          aria-label={t("back")}
          className="-mr-1 flex size-11 shrink-0 items-center text-text"
        >
          <ArrowLeft aria-hidden="true" size={22} strokeWidth={1.6} absoluteStrokeWidth />
        </Link>
        <h1 className="min-w-0 flex-1 font-display text-h1 text-text">
          {t(dishId === undefined ? "newTitle" : "editTitle")}
        </h1>
      </header>
      {/* Hasta leer el repositorio no se pinta: se partiría de los datos del seed. */}
      {ready && <DishFields menu={menu} dish={dish} listPath={listPath} />}
    </main>
  );
}

function DishFields({
  menu,
  dish,
  listPath,
}: {
  menu: MenuSnapshot;
  /** Plato que se edita; falta en uno nuevo. */
  dish?: Dish;
  listPath: string;
}) {
  // El layout solo deja pasar los idiomas de `routing.locales`.
  const locale = useLocale() as Locale;
  const router = useRouter();
  const { showNotice } = usePanelNotice();
  const t = useTranslations("admin.form");
  const tDialog = useTranslations("admin.dialog");
  const tAllergens = useTranslations("allergens");
  /** Lo guardado al abrir el formulario. */
  const [initialDraft] = useState<DishDraft>(() =>
    dish ? draftFromDish(dish, locale) : emptyDraft(),
  );
  const [draft, setDraft] = useState(initialDraft);
  /** Campos que fallaban en el último intento de guardar. */
  const [flagged, setFlagged] = useState<DishDraftField[]>([]);
  const summaryRef = useRef<HTMLDivElement>(null);
  /** Hay un guardado o un borrado en marcha. */
  const savingRef = useRef(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  /** Mientras se procesa una foto no se puede guardar: iría la anterior. */
  const [processingPhoto, setProcessingPhoto] = useState(false);
  // Una foto a medio procesar también se perdería.
  useLeaveGuard(processingPhoto || !isSameDraft(draft, initialDraft));
  /** Cuenta los intentos fallidos, para llevar al resumen en cada uno. */
  const [attempt, setAttempt] = useState(0);

  // Cada mensaje desaparece en cuanto su campo se corrige.
  const invalid = validateDraft(draft, menu.categories);
  const errors = flagged.filter((field) => invalid.includes(field));
  const errorFor = (field: DishDraftField) =>
    errors.includes(field) ? t(`errors.${field}`) : undefined;

  // El resumen está arriba y "Guardar" abajo: sin esto podría quedar fuera de la vista.
  useEffect(() => {
    if (attempt === 0) return;
    window.scrollTo({ top: 0 });
    summaryRef.current?.focus({ preventScroll: true });
  }, [attempt]);

  const update = <K extends keyof DishDraft>(key: K, value: DishDraft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const toggleAllergen = (id: AllergenId, checked: boolean) =>
    setDraft((current) => ({
      ...current,
      allergens: checked
        ? [...current.allergens, id]
        : current.allergens.filter((other) => other !== id),
    }));

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (savingRef.current || processingPhoto) return;
    setFlagged(invalid);
    if (invalid.length > 0) {
      setAttempt((current) => current + 1);
      return;
    }
    await persist(
      () => getMenuRepository().saveDish(draftToDish(draft, menu, dish)),
      "saved",
    );
  }

  async function handleDelete({ restaurantId, id }: Dish) {
    setConfirmingDelete(false);
    await persist(() => getMenuRepository().deleteDish(restaurantId, id), "deleted");
  }

  /** Escribe en el repositorio y, si sale bien, vuelve a la lista con el aviso. */
  async function persist(write: () => Promise<void>, done: "saved" | "deleted") {
    if (savingRef.current) return;
    savingRef.current = true;
    try {
      await write();
    } catch (error) {
      // Sigue en el formulario con lo escrito.
      savingRef.current = false;
      showNotice(error instanceof StorageFullError ? "storageFull" : "saveError");
      return;
    }
    showNotice(done);
    // `replace`: Atrás no vuelve a abrir el formulario.
    router.replace(listPath);
  }

  return (
    // `noValidate`: los errores se muestran con el diseño del panel.
    // El margen inferior deja el último campo por encima de las acciones y del aviso.
    <form
      noValidate
      onSubmit={handleSubmit}
      className={`flex flex-col gap-5 px-4 pt-2 ${dish ? "pb-46" : "pb-37"}`}
    >
      {errors.length > 0 && (
        // Resumen de errores (Figma 11:6294).
        <div
          ref={summaryRef}
          role="alert"
          tabIndex={-1}
          className="flex gap-2 rounded-lg border border-error bg-surface p-3 text-error"
        >
          <CircleAlert
            aria-hidden="true"
            size={18}
            strokeWidth={1.6}
            absoluteStrokeWidth
            className="shrink-0"
          />
          <ul className="flex min-w-0 flex-col gap-1 text-small font-normal">
            {errors.map((field) => (
              <li key={field}>{t(`errors.${field}`)}</li>
            ))}
          </ul>
        </div>
      )}
      <PhotoPicker
        value={draft.image}
        onChange={(image) => update("image", image)}
        onBusyChange={setProcessingPhoto}
      />
      <TextField
        label={t("nameEs")}
        name="nameEs"
        lang="es"
        autoComplete="off"
        aria-required
        error={errorFor("nameEs")}
        value={draft.nameEs}
        onChange={(event) => update("nameEs", event.target.value)}
      />
      <TextField
        label={t("nameEn")}
        name="nameEn"
        lang="en"
        autoComplete="off"
        value={draft.nameEn}
        onChange={(event) => update("nameEn", event.target.value)}
      />
      <TextArea
        label={t("descriptionEs")}
        name="descriptionEs"
        lang="es"
        value={draft.descriptionEs}
        onChange={(event) => update("descriptionEs", event.target.value)}
      />
      <TextArea
        label={t("descriptionEn")}
        name="descriptionEn"
        lang="en"
        value={draft.descriptionEn}
        onChange={(event) => update("descriptionEn", event.target.value)}
      />
      <TextField
        label={t("price")}
        name="price"
        inputMode="decimal"
        autoComplete="off"
        aria-required
        error={errorFor("price")}
        value={draft.price}
        onChange={(event) => update("price", event.target.value)}
      />
      <SelectField
        label={t("category")}
        name="categoryId"
        aria-required
        placeholder={t("categoryPlaceholder")}
        error={errorFor("categoryId")}
        options={[...menu.categories]
          .sort((a, b) => a.order - b.order)
          .map(({ id, name }) => ({ value: id, label: localizedText(name, locale) }))}
        value={draft.categoryId}
        onChange={(event) => update("categoryId", event.target.value)}
      />
      {/* Alérgenos (Figma 11:6210). */}
      <fieldset className="min-w-0">
        <legend className="mb-2 text-small text-text">{t("allergens")}</legend>
        <div className="grid grid-cols-2 gap-x-4 gap-y-2">
          {ALLERGENS.map(({ id }) => (
            <Checkbox
              key={id}
              name="allergens"
              value={id}
              label={tAllergens(id)}
              checked={draft.allergens.includes(id)}
              onChange={(event) => toggleAllergen(id, event.target.checked)}
            />
          ))}
        </div>
      </fieldset>
      {/* Recomendación (Figma 11:6262). */}
      <div className="border-t border-border pt-3">
        <Checkbox
          name="recommended"
          label={t("recommended")}
          checked={draft.recommended}
          onChange={(event) => update("recommended", event.target.checked)}
        />
      </div>
      {/* Acciones fijas (Figma 11:6267), justo encima de la barra inferior. */}
      <div className="fixed inset-x-0 bottom-20 z-20 mx-auto flex w-full max-w-lg flex-col gap-1 border-t border-border bg-bg px-4 py-2">
        <PanelNotice />
        <Button type="submit" disabled={processingPhoto}>
          {t("save")}
        </Button>
        {dish && (
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => setConfirmingDelete(true)}
            className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg text-body font-medium text-primary focus-visible:outline-2 focus-visible:outline-primary"
          >
            <Trash2 aria-hidden="true" size={18} strokeWidth={1.6} absoluteStrokeWidth />
            {t("delete")}
          </button>
        )}
      </div>
      {dish && (
        <ConfirmDialog
          open={confirmingDelete}
          title={tDialog("deleteTitle", { name: localizedText(dish.name, locale) })}
          message={tDialog("deleteMessage")}
          cancelLabel={tDialog("cancel")}
          confirmLabel={tDialog("confirmDelete")}
          onCancel={() => setConfirmingDelete(false)}
          onConfirm={() => void handleDelete(dish)}
        />
      )}
    </form>
  );
}
