export interface Session {
  restaurantId: string;
  email: string;
  /** ISO 8601. */
  signedInAt: string;
}

/**
 * Único punto de acceso de la UI a la sesión del panel.
 * Fase 1: `LocalAuthRepository` (cuenta de demo + localStorage). Fase 2: Supabase Auth.
 */
export interface AuthRepository {
  getSession(restaurantId: string): Promise<Session | null>;
  /** `null` si las credenciales no valen. */
  signIn(restaurantId: string, email: string, password: string): Promise<Session | null>;
  signOut(restaurantId: string): Promise<void>;
}
