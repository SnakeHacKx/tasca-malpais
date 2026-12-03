import { Suspense } from "react";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { QrScreen } from "@/components/admin/qr-screen";
import { getMenuRepository } from "@/lib/data";
import { routing } from "@/i18n/routing";

type Props = PageProps<"/[locale]/[restaurant]/admin/qr">;

export default function QrPage({ params }: Props) {
  // `params` se lee dentro de Suspense para que la navegación sea instantánea (Cache Components).
  return (
    <Suspense fallback={null}>
      <QrContent params={params} />
    </Suspense>
  );
}

async function QrContent({ params }: { params: Props["params"] }) {
  const { locale, restaurant } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const menu = await getMenuRepository().getMenu(restaurant);
  if (!menu) notFound();

  return <QrScreen initial={menu} />;
}
