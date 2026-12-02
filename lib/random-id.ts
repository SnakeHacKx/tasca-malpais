/**
 * `${prefix}-` más 8 caracteres hexadecimales.
 * Sin `crypto.randomUUID`, que no existe al probar por `http` desde el móvil.
 */
export function randomId(prefix: string): string {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  return `${prefix}-${Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}
