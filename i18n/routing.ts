import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["es", "en"],
  defaultLocale: "es",
  // Siempre /es/... o /en/...: URLs predecibles para QR y varios restaurantes.
  localePrefix: "always",
  // `/` va siempre a `/es`, sin mirar Accept-Language ni cookie.
  localeDetection: false,
});
