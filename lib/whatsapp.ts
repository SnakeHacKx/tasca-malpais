const PHONE = /^\+?[\d\s()-]+$/;
const LINK = /^https:\/\/wa\.me\/\+?(\d+)/;

/** Enlace `https://wa.me/<dígitos>`, "" si el texto está vacío, o `null` si no vale. */
export function whatsappLinkFromPhone(phone: string): string | null {
  const text = phone.trim();
  if (!text) return "";
  if (!PHONE.test(text)) return null;
  const digits = text.replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15 ? `https://wa.me/${digits}` : null;
}

/** "+<dígitos>", o "" si el enlace no es de `wa.me`. */
export function phoneFromWhatsappLink(link: string): string {
  const digits = LINK.exec(link)?.[1];
  return digits ? `+${digits}` : "";
}
