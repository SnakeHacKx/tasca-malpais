"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { CircleAlert } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { RestaurantSeal } from "@/components/menu/restaurant-seal";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { useRouter } from "@/i18n/navigation";
import { DEMO_CREDENTIALS, getAuthRepository } from "@/lib/auth";
import { useSession } from "@/lib/auth/use-session";
import type { Locale, MenuSnapshot } from "@/lib/data";
import { useMenu } from "@/lib/data/use-menu";
import { adminTitle } from "@/lib/document-title";
import { useDocumentTitle } from "@/lib/use-document-title";

/** Pantalla de acceso al panel (Figma A1 11:5959; con error, 11:5982). */
export function LoginForm({ initial }: { initial: MenuSnapshot }) {
  const { restaurant } = useMenu(initial).menu;
  // El layout solo deja pasar los idiomas de `routing.locales`.
  const locale = useLocale() as Locale;
  useDocumentTitle(adminTitle(restaurant.name, locale));
  const { status } = useSession(restaurant.id);
  const router = useRouter();
  const t = useTranslations("admin");
  const dishesPath = `/${restaurant.slug}/admin/platos`;

  // Con la sesión abierta no hay nada que hacer aquí.
  useEffect(() => {
    if (status === "authenticated") router.replace(dishesPath);
  }, [status, router, dishesPath]);

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-11 px-4 pt-33.5 pb-8">
      <div className="flex flex-col items-center gap-4 text-center">
        <RestaurantSeal
          monogram={restaurant.monogram}
          logo={restaurant.logo}
          className="size-20"
          mountainWidth={40}
        />
        <p className="text-identity text-text">{restaurant.name}</p>
        <p className="text-small font-normal text-text-secondary uppercase">{t("panel")}</p>
      </div>
      {/* Solo sin sesión. Al ocultarse la página se desmonta, y vuelve con los campos vacíos. */}
      {status === "anonymous" && (
        <Access restaurantId={restaurant.id} onSignedIn={() => router.replace(dishesPath)} />
      )}
    </main>
  );
}

function Access({
  restaurantId,
  onSignedIn,
}: {
  restaurantId: string;
  onSignedIn: () => void;
}) {
  const t = useTranslations("admin.login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [failed, setFailed] = useState(false);
  const submittingRef = useRef(false);
  const demo = DEMO_CREDENTIALS[restaurantId];

  const fill = (nextEmail: string, nextPassword: string) => {
    setEmail(nextEmail);
    setPassword(nextPassword);
    setFailed(false);
  };

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    const session = await getAuthRepository()
      .signIn(restaurantId, email, password)
      .catch(() => null);
    submittingRef.current = false;
    if (session) onSignedIn();
    else setFailed(true);
  }

  return (
    // `noValidate`: cualquier fallo, campos vacíos incluidos, muestra el mismo aviso.
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-6">
      <h1 className="text-center font-display text-h1 text-text">{t("title")}</h1>
      <div className="flex flex-col gap-4">
        <TextField
          label={t("email")}
          type="email"
          name="email"
          autoComplete="username"
          autoCapitalize="none"
          placeholder={t("emailPlaceholder")}
          value={email}
          onChange={(event) => fill(event.target.value, password)}
        />
        <TextField
          label={t("password")}
          type="password"
          name="password"
          autoComplete="current-password"
          placeholder={t("passwordPlaceholder")}
          value={password}
          onChange={(event) => fill(email, event.target.value)}
        />
      </div>
      <div className="flex flex-col gap-3">
        <Button type="submit">{t("submit")}</Button>
        {failed && (
          <p role="alert" className="flex gap-2 text-small font-normal text-error">
            <CircleAlert
              aria-hidden="true"
              size={18}
              strokeWidth={1.6}
              absoluteStrokeWidth
              className="shrink-0"
            />
            {t("error")}
          </p>
        )}
      </div>
      {demo && (
        <button
          type="button"
          onClick={() => fill(demo.email, demo.password)}
          className="min-h-11 cursor-pointer self-center px-2 text-small text-primary underline"
        >
          {t("useDemo")}
        </button>
      )}
    </form>
  );
}
