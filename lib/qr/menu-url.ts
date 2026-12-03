const LOCAL_HOSTNAMES = ["localhost", "127.0.0.1", "[::1]"];

/** Origen de `NEXT_PUBLIC_SITE_URL` si es http(s) válido; si no, `fallback`. */
export function resolveSiteOrigin(envValue: string | undefined, fallback: string): string {
  if (!envValue || !URL.canParse(envValue)) return fallback;
  const url = new URL(envValue);
  return url.protocol === "http:" || url.protocol === "https:" ? url.origin : fallback;
}

/** `${origin}/es/${slug}`. */
export function menuUrl(origin: string, slug: string): string {
  // Siempre en español: el comensal cambia de idioma en la carta.
  return `${origin}/es/${slug}`;
}

/** `true` para localhost, *.localhost, 127.0.0.1 y [::1]. */
export function isLocalOrigin(origin: string): boolean {
  const { hostname } = new URL(origin);
  return LOCAL_HOSTNAMES.includes(hostname) || hostname.endsWith(".localhost");
}
