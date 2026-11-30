import type { AuthRepository } from "./auth-repository";
import { LocalAuthRepository } from "./local-auth-repository";

export type { AuthRepository, Session } from "./auth-repository";
export { DEMO_CREDENTIALS } from "./demo-credentials";

let browserInstance: AuthRepository | undefined;

/**
 * Único punto por el que la UI obtiene la autenticación.
 * En el navegador es un singleton (conserva el fallback en memoria); en el servidor se crea
 * uno nuevo por llamada para no compartir estado entre peticiones. Para pasar a Supabase
 * basta con devolver aquí otra implementación.
 */
export function getAuthRepository(): AuthRepository {
  if (typeof window === "undefined") return new LocalAuthRepository(null);
  browserInstance ??= new LocalAuthRepository();
  return browserInstance;
}
