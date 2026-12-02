import { Suspense } from "react";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { redirect } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

type Props = PageProps<"/[locale]/[restaurant]/admin">;

export default function AdminPage({ params }: Props) {
  return (
    <Suspense fallback={null}>
      <RedirectToDishes params={params} />
    </Suspense>
  );
}

/** `/admin` no tiene contenido propio: lleva a la lista de platos. */
async function RedirectToDishes({ params }: { params: Props["params"] }): Promise<never> {
  const { locale, restaurant } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  return redirect({ href: `/${restaurant}/admin/platos`, locale });
}
