"use client";

import {
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { Trash2, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { TextField } from "@/components/ui/text-field";
import {
  CategoryNotEmptyError,
  getMenuRepository,
  localizedText,
  StorageFullError,
  type Category,
  type Locale,
  type MenuSnapshot,
} from "@/lib/data";
import {
  draftFromCategory,
  draftToCategory,
  emptyCategoryDraft,
  isSameCategoryDraft,
  validateCategoryDraft,
  type CategoryDraft,
  type CategoryNameError,
} from "@/lib/category-draft";
import { PanelNotice, usePanelNotice } from "./panel-guard";

type FormProps = {
  menu: MenuSnapshot;
  /** Categoría que se edita; falta en una nueva. */
  category?: Category;
  onClose: () => void;
  /** Ya está guardada en el repositorio. */
  onSaved: () => Promise<void>;
  /** Pide borrar la categoría que se edita. */
  onDelete: () => void;
  /** Avisa de si hay cambios sin guardar. */
  onUnsavedChange: (unsaved: boolean) => void;
};

/** Hoja para crear o editar una categoría. No está en Figma: sigue los campos de A3. */
export function CategorySheet({
  open,
  visit,
  onDeleted,
  onStale,
  ...form
}: Omit<FormProps, "onDelete" | "onUnsavedChange"> & {
  open: boolean;
  /** Cambia en cada apertura: el formulario parte siempre de lo guardado. */
  visit: number;
  /** Ya está borrada del repositorio. */
  onDeleted: () => Promise<void>;
  /** La carta pintada ya no coincide con la guardada. */
  onStale: () => Promise<void>;
}) {
  const titleId = `${useId()}-title`;
  const { menu, category } = form;
  const deletion = useDeletion({ menu, category, visit, onDeleted, onStale });
  const discard = useDiscardPrompt(visit, form.onClose);
  // El layout solo deja pasar los idiomas de `routing.locales`.
  const locale = useLocale() as Locale;
  const t = useTranslations("admin.dialog");
  const name = category ? localizedText(category.name, locale) : "";
  const prompt = open ? deletion.prompt : null;
  // Un solo diálogo para las dos preguntas: si se desmontara, no devolvería el foco.
  const notEmpty = prompt?.kind === "notEmpty" ? prompt : null;

  return (
    <>
      {/*
       * Antes que la hoja: si las dos se cierran a la vez, el diálogo debe soltar primero
       * el bloqueo del scroll, o la página se quedaría sin poder desplazarse.
       */}
      <ConfirmDialog
        open={prompt !== null}
        title={t(notEmpty ? "notEmptyTitle" : "deleteTitle", { name })}
        message={notEmpty ? t("notEmptyMessage", { count: notEmpty.count }) : t("deleteMessage")}
        cancelLabel={t(notEmpty ? "understood" : "cancel")}
        confirmLabel={t("confirmDelete")}
        onCancel={deletion.cancel}
        onConfirm={notEmpty ? undefined : () => void deletion.confirm()}
      />
      <ConfirmDialog
        open={open && discard.asking}
        title={t("discardTitle")}
        message={t("discardMessage")}
        cancelLabel={t("keepEditing")}
        confirmLabel={t("discard")}
        onCancel={discard.keepEditing}
        onConfirm={discard.confirm}
      />
      <BottomSheet open={open} onClose={discard.requestClose} labelledBy={titleId}>
        <CategoryForm
          key={visit}
          titleId={titleId}
          {...form}
          onClose={discard.requestClose}
          onDelete={deletion.request}
          onUnsavedChange={discard.setUnsaved}
        />
      </BottomSheet>
    </>
  );
}

/** Cerrar la hoja con cambios sin guardar pide confirmación. */
function useDiscardPrompt(visit: number, close: () => void) {
  const unsavedRef = useRef(false);
  /** Apertura de la hoja en la que se está preguntando: en la siguiente ya no vale. */
  const [askingVisit, setAskingVisit] = useState<number | null>(null);
  const setUnsaved = useCallback((unsaved: boolean) => {
    unsavedRef.current = unsaved;
  }, []);

  return {
    asking: askingVisit === visit,
    setUnsaved,
    /** Devuelve `false` si en vez de cerrar pregunta. */
    requestClose(): void | false {
      if (!unsavedRef.current) return close();
      // Se cierra y se vuelve a abrir: si Esc ha reabierto la hoja, la pregunta quedaría debajo.
      setAskingVisit(null);
      setTimeout(() => setAskingVisit(visit));
      return false;
    },
    keepEditing: () => setAskingVisit(null),
    confirm() {
      setAskingVisit(null);
      close();
    },
  };
}

type Prompt = { kind: "confirm" } | { kind: "notEmpty"; count: number };

/** Borrado de la categoría abierta: solo si no tiene platos. */
function useDeletion({
  menu,
  category,
  visit,
  onDeleted,
  onStale,
}: {
  menu: MenuSnapshot;
  category?: Category;
  visit: number;
  onDeleted: () => Promise<void>;
  onStale: () => Promise<void>;
}) {
  const { showNotice } = usePanelNotice();
  /** Diálogo abierto, y en qué apertura de la hoja: en la siguiente ya no vale. */
  const [state, setState] = useState<(Prompt & { visit: number }) | null>(null);
  const busyRef = useRef(false);

  /** Platos que tiene ahora: otra pestaña ha podido cambiarlos. */
  async function countDishes(id: string) {
    const fresh = await getMenuRepository()
      .getMenu(menu.restaurant.slug)
      .catch(() => null);
    return (fresh ?? menu).dishes.filter((dish) => dish.categoryId === id).length;
  }

  async function request() {
    if (!category || busyRef.current) return;
    busyRef.current = true;
    const count = await countDishes(category.id);
    busyRef.current = false;
    setState(count > 0 ? { kind: "notEmpty", count, visit } : { kind: "confirm", visit });
  }

  async function confirm() {
    if (!category || busyRef.current) return;
    busyRef.current = true;
    setState(null);
    try {
      await getMenuRepository().deleteCategory(category.restaurantId, category.id);
    } catch (error) {
      busyRef.current = false;
      if (error instanceof CategoryNotEmptyError) {
        // Le han añadido un plato después de preguntar.
        await onStale().catch(() => {});
        setState({ kind: "notEmpty", count: await countDishes(category.id), visit });
      } else {
        showNotice(error instanceof StorageFullError ? "storageFull" : "saveError");
      }
      return;
    }
    await onDeleted();
    busyRef.current = false;
  }

  return {
    prompt: state?.visit === visit ? state : null,
    request: () => void request(),
    confirm,
    cancel: () => setState(null),
  };
}

function CategoryForm({
  titleId,
  menu,
  category,
  onClose,
  onSaved,
  onDelete,
  onUnsavedChange,
}: FormProps & { titleId: string }) {
  const { showNotice } = usePanelNotice();
  const t = useTranslations("admin");
  // `category` no cambia mientras la hoja está abierta: cada apertura monta otro formulario.
  /** Lo guardado al abrir la hoja. */
  const [initialDraft] = useState<CategoryDraft>(() =>
    category ? draftFromCategory(category) : emptyCategoryDraft(),
  );
  const [draft, setDraft] = useState(initialDraft);
  const unsaved = !isSameCategoryDraft(draft, initialDraft);
  useLayoutEffect(() => onUnsavedChange(unsaved), [unsaved, onUnsavedChange]);
  /** Fallo del último intento de guardar. */
  const [error, setError] = useState<CategoryNameError | null>(null);
  const savingRef = useRef(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingRef.current) return;
    const invalid = validateCategoryDraft(draft, menu.categories, category?.id);
    setError(invalid);
    if (invalid) {
      event.currentTarget.querySelector<HTMLInputElement>("[name=nameEs]")?.focus();
      return;
    }
    savingRef.current = true;
    try {
      await getMenuRepository().saveCategory(draftToCategory(draft, menu, category));
    } catch (cause) {
      // La hoja sigue abierta con lo escrito.
      savingRef.current = false;
      showNotice(cause instanceof StorageFullError ? "storageFull" : "saveError");
      return;
    }
    await onSaved();
  }

  return (
    // `noValidate`: los errores se muestran con el diseño del panel.
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5 pb-6">
      <div className="flex items-center justify-between gap-3 px-4">
        <h2 id={titleId} className="font-display text-h1 text-text">
          {t(category ? "categories.editTitle" : "categories.newTitle")}
        </h2>
        {/* Recibe el foco al abrir: enfocar un campo sacaría el teclado sin pedirlo. */}
        <button
          type="button"
          data-autofocus
          aria-label={t("categories.close")}
          onClick={onClose}
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border bg-surface text-text"
        >
          <X aria-hidden="true" size={24} strokeWidth={1.5} />
        </button>
      </div>
      <div className="flex flex-col gap-5 px-4">
        <TextField
          label={t("categories.nameEs")}
          name="nameEs"
          lang="es"
          autoComplete="off"
          aria-required
          error={error ? t(`categories.errors.${error}`) : undefined}
          value={draft.nameEs}
          onChange={(event) => {
            setDraft((current) => ({ ...current, nameEs: event.target.value }));
            setError(null);
          }}
        />
        <TextField
          label={t("categories.nameEn")}
          name="nameEn"
          lang="en"
          autoComplete="off"
          value={draft.nameEn}
          onChange={(event) => setDraft((current) => ({ ...current, nameEn: event.target.value }))}
        />
      </div>
      <div className="relative flex flex-col gap-1 px-4">
        {/* Dentro de la hoja: el aviso de la pantalla queda tapado por ella. */}
        <PanelNotice />
        <Button type="submit" large>
          {t("form.save")}
        </Button>
        {category && (
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={onDelete}
            className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg text-body font-medium text-primary focus-visible:outline-2 focus-visible:outline-primary"
          >
            <Trash2 aria-hidden="true" size={18} strokeWidth={1.6} absoluteStrokeWidth />
            {t("categories.delete")}
          </button>
        )}
      </div>
    </form>
  );
}
