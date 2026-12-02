"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { getMenuRepository, StorageFullError, type Category, type MenuSnapshot } from "@/lib/data";
import {
  draftFromCategory,
  draftToCategory,
  emptyCategoryDraft,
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
};

/** Hoja para crear o editar una categoría. No está en Figma: sigue los campos de A3. */
export function CategorySheet({
  open,
  visit,
  ...form
}: FormProps & {
  open: boolean;
  /** Cambia en cada apertura: el formulario parte siempre de lo guardado. */
  visit: number;
}) {
  const titleId = `${useId()}-title`;

  return (
    <BottomSheet open={open} onClose={form.onClose} labelledBy={titleId}>
      <CategoryForm key={visit} titleId={titleId} {...form} />
    </BottomSheet>
  );
}

function CategoryForm({
  titleId,
  menu,
  category,
  onClose,
  onSaved,
}: FormProps & { titleId: string }) {
  const { showNotice } = usePanelNotice();
  const t = useTranslations("admin");
  // `category` no cambia mientras la hoja está abierta: cada apertura monta otro formulario.
  const [draft, setDraft] = useState<CategoryDraft>(() =>
    category ? draftFromCategory(category) : emptyCategoryDraft(),
  );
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
      <div className="relative px-4">
        {/* Dentro de la hoja: el aviso de la pantalla queda tapado por ella. */}
        <PanelNotice />
        <Button type="submit" large>
          {t("form.save")}
        </Button>
      </div>
    </form>
  );
}
