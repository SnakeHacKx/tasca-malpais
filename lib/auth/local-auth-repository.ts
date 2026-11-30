import type { AuthRepository, Session } from "./auth-repository";
import { DEMO_CREDENTIALS } from "./demo-credentials";

export const sessionStorageKey = (restaurantId: string) => `tasca:v1:session:${restaurantId}`;

function getBrowserStorage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    // Acceso denegado (modo privado, cookies bloqueadas).
    return null;
  }
}

function isSession(value: unknown, restaurantId: string): value is Session {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Partial<Session>;
  return (
    v.restaurantId === restaurantId &&
    typeof v.email === "string" &&
    typeof v.signedInAt === "string"
  );
}

const normalizeEmail = (email: string) => email.trim().toLowerCase();

/**
 * Cuenta de demo + localStorage. Lectura: memoria → localStorage.
 * Sin localStorage (servidor, modo privado, cuota llena) la sesión vive en memoria.
 */
export class LocalAuthRepository implements AuthRepository {
  private readonly memory = new Map<string, Session>();

  constructor(private readonly storage: Storage | null = getBrowserStorage()) {}

  async getSession(restaurantId: string): Promise<Session | null> {
    const inMemory = this.memory.get(restaurantId);
    if (inMemory) return { ...inMemory };
    return this.readStorage(restaurantId);
  }

  async signIn(restaurantId: string, email: string, password: string): Promise<Session | null> {
    const account = DEMO_CREDENTIALS[restaurantId];
    if (
      !account ||
      normalizeEmail(email) !== normalizeEmail(account.email) ||
      password !== account.password
    ) {
      return null;
    }

    const session: Session = {
      restaurantId,
      email: account.email,
      signedInAt: new Date().toISOString(),
    };
    this.write(session);
    return { ...session };
  }

  async signOut(restaurantId: string): Promise<void> {
    this.memory.delete(restaurantId);
    try {
      this.storage?.removeItem(sessionStorageKey(restaurantId));
    } catch {
      // Storage bloqueado: no hay nada guardado que borrar.
    }
  }

  private readStorage(restaurantId: string): Session | null {
    if (!this.storage) return null;
    try {
      const raw = this.storage.getItem(sessionStorageKey(restaurantId));
      if (!raw) return null;
      const parsed: unknown = JSON.parse(raw);
      return isSession(parsed, restaurantId) ? parsed : null;
    } catch {
      // JSON roto o storage inaccesible: cuenta como sin sesión.
      return null;
    }
  }

  private write(session: Session): void {
    if (this.storage) {
      try {
        this.storage.setItem(sessionStorageKey(session.restaurantId), JSON.stringify(session));
        this.memory.delete(session.restaurantId);
        return;
      } catch {
        // Cuota llena o storage bloqueado: cae a memoria.
      }
    }
    this.memory.set(session.restaurantId, { ...session });
  }
}
