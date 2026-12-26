// The WhatsApp support number (set NEXT_PUBLIC_WHATSAPP_NUMBER in Vercel, e.g. 2556XXXXXXXX).
export const WHATSAPP = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, "");

/** A wa.me link to the support number, optionally with a message typed in. Empty if no number is set. */
export function waLink(text?: string) {
  if (!WHATSAPP) return "";
  return `https://wa.me/${WHATSAPP}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

/** The number written for people: +255 670 122 477. */
export function waDisplay() {
  const n = WHATSAPP;
  if (n.length !== 12) return n ? `+${n}` : "";
  return `+${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6, 9)} ${n.slice(9)}`;
}
