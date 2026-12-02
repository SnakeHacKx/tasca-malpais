"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { ExternalLink } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useCategoryCount } from "@/components/menu/menu-section";
import { Button } from "@/components/ui/button";
import { Toast } from "@/components/ui/toast";
import { Link } from "@/i18n/navigation";
import {
  getMenuRepository,
  type Category,
  type Dish,
  type Locale,
  type MenuSnapshot,
} from "@/lib/data";
import { useMenu } from "@/lib/data/use-menu";
import { DishRow } from "./dish-row";

const NOTICE_MS = 3000;

/** Lista de platos del panel (Figma A2 11:6008). */
export function DishList({ initial }: { initial: MenuSnapshot }) {
  const { menu, ready, reload } = useMenu(initial);
  const [notice, showNotice] = useNotice();
  const { pending, change } = useAvailability(reload, showNotice);
  // El layout solo deja pasar los idiomas de `routing.locales`.
  const locale = useLocale() as Locale;
  const t = useTranslations("admin");

  // A diferencia de la carta, las categorías vacías se muestran.
  const sections = [...menu.categories]
    .sort((a, b) => a.order - b.order)
    .map((category) => ({
      category,
      dishes: menu.dishes
        .filter((dish) => dish.categoryId === category.id)
        .sort((a, b) => a.order - b.order)
        .map((dish) => ({ ...dish, available: pending.get(dish.id) ?? dish.available })),
    }));

  return (
    <main>
      {/* Cabecera de pantalla del panel (Figma 11:6009). */}
      <header className="flex h-22 items-center gap-2 px-4 pt-4">
        <h1 className="min-w-0 flex-1 font-display text-h1 text-text">{t("nav.dishes")}</h1>
        {/* En otra pestaña, para no perder el panel. */}
        <Link
          href={`/${menu.restaurant.slug}`}
          target="_blank"
          rel="noopener"
          className="flex min-h-11 shrink-0 items-center gap-1.5 text-small text-primary"
        >
          {t("dishes.viewMenu")}
          <ExternalLink aria-hidden="true" size={16} strokeWidth={1.6} absoluteStrokeWidth />
        </Link>
      </header>
      {/* Hasta leer el repositorio no se pinta: se guardaría sobre los datos del seed. */}
      {ready && (
        // El margen inferior deja el último plato por encima del botón y del aviso fijos.
        <div className="flex flex-col gap-6 px-4 pt-2 pb-34">
          {sections.map(({ category, dishes }) => (
            <DishSection
              key={category.id}
              category={category}
              dishes={dishes}
              locale={locale}
              onAvailabilityChange={change}
            />
          ))}
        </div>
      )}
      {/* Acciones de la lista (Figma 11:6152), justo encima de la barra inferior. */}
      <div className="fixed inset-x-0 bottom-20 z-10 mx-auto w-full max-w-lg bg-bg px-4 pt-3">
        {/* Se activa con el alta de platos (spec 06). */}
        <Button disabled>{t("dishes.newDish")}</Button>
        {/* El aviso va bajo el botón y lo empuja hacia arriba (Figma A9 11:6880). */}
        <div role="status" className={notice ? "pt-4 pb-3" : "pb-4"}>
          {notice && (
            <Toast tone={notice.saved ? "success" : "error"}>
              {t(notice.saved ? "dishes.saved" : "dishes.saveError")}
            </Toast>
          )}
        </div>
      </div>
    </main>
  );
}

/** Aviso del último guardado; desaparece solo. */
function useNotice() {
  // Un objeto nuevo en cada aviso: así el plazo vuelve a empezar aunque el texto se repita.
  const [notice, setNotice] = useState<{ saved: boolean } | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  // Next conserva oculta la pantalla: al volver no debe reaparecer un aviso antiguo.
  useLayoutEffect(() => () => setNotice(null), []);

  return [notice, (saved: boolean) => setNotice({ saved })] as const;
}

/** Cambios de disponibilidad: se ven al instante y se deshacen si no se pueden guardar. */
function useAvailability(reload: () => Promise<void>, onSave: (saved: boolean) => void) {
  /** Valores todavía sin confirmar, por id de plato; mandan sobre los de la carta leída. */
  const [pending, setPending] = useState<ReadonlyMap<string, boolean>>(new Map());
  /** Número del último cambio pedido de cada plato. */
  const latestRef = useRef(new Map<string, number>());

  async function change(dish: Dish, available: boolean) {
    const request = (latestRef.current.get(dish.id) ?? 0) + 1;
    latestRef.current.set(dish.id, request);
    setPending((current) => new Map(current).set(dish.id, available));
    // Vuelve a mandar la carta leída, salvo que haya un cambio posterior del mismo plato.
    const settle = () => {
      if (latestRef.current.get(dish.id) !== request) return;
      setPending((current) => {
        const next = new Map(current);
        next.delete(dish.id);
        return next;
      });
    };

    try {
      await getMenuRepository().saveDish({ ...dish, available });
    } catch {
      settle();
      onSave(false);
      return;
    }
    onSave(true);
    // Ya está guardado: si no se puede releer, se mantiene el valor nuevo.
    await reload().then(settle, () => {});
  }

  return { pending, change };
}

function DishSection({
  category,
  dishes,
  locale,
  onAvailabilityChange,
}: {
  category: Category;
  dishes: Dish[];
  locale: Locale;
  onAvailabilityChange: (dish: Dish, available: boolean) => void;
}) {
  const count = useCategoryCount(category, locale, dishes.length);
  // Prefijo único: Next conserva oculta la lista del otro idioma al cambiar de ruta.
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-3">
        <h2 id={headingId} className="text-body font-semibold text-text">
          {category.name[locale]}
        </h2>
        <p className="text-small font-normal whitespace-nowrap text-text-secondary">{count}</p>
      </div>
      <ul className="flex flex-col gap-2.5">
        {dishes.map((dish) => (
          <li key={dish.id}>
            <DishRow
              dish={dish}
              locale={locale}
              onAvailabilityChange={(available) => onAvailabilityChange(dish, available)}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
