import { redirect } from "next/navigation";

// Restaurante de demostración al que lleva `/{locale}` (la plataforma es multi-restaurante).
const DEFAULT_RESTAURANT = "tasca-malpais";

export default async function LocaleHome({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  redirect(`/${locale}/${DEFAULT_RESTAURANT}`);
}
