// Partners who earn a commission on sales from their link or their promo code.
// To add a partner: add a line here, e.g.
//   mwanzo: { name: "Mwanzo TV", commission: 0.3, discount: { single: 1000, pack10: 3000 }, promo: "MWANZO" },
// Their link becomes  https://<your-site>/mwanzo  and their followers can also type the promo code at checkout.
// discount = TZS taken off the customer's price, per product (0 for none). Keys: lowercase letters and numbers only.
type Partner = { name: string; commission: number; discount: { single: number; pack10: number }; promo: string };
export const AFFILIATES: Record<string, Partner> = {
  // One CV 4,900 -> 3,900 (he gets 1,500). Package 30,000 -> 27,000 (he gets 13,050).
  hamasika: { name: "Hamasika TV", commission: 0.5, discount: { single: 1_000, pack10: 3_000 }, promo: "HAMASIKA" },
};

// Taken off each sale before the partner's share is worked out (AI, hosting and other costs).
// Example: a TZS 3,900 CV (after the 1,000 discount) -> (3,900 - 900) x 50% = TZS 1,500 for the partner.
export const COST_DEDUCTION: Record<"single" | "pack10", number> = { single: 900, pack10: 900 };

export const commissionFor = (code: string, plan: "single" | "pack10", amount: number) =>
  Math.round(Math.max(0, amount - COST_DEDUCTION[plan]) * AFFILIATES[code].commission);

export const REF_COOKIE = "pk_ref";
export const REF_DAYS = 30; // a sale counts for the partner if the customer pays within 30 days of clicking

/** Finds the partner for a promo code typed by the customer (capital or small letters both work). */
export function affiliateForPromo(code: string | undefined | null): string | undefined {
  const c = (code ?? "").trim().toUpperCase();
  if (!c) return undefined;
  return Object.keys(AFFILIATES).find((k) => AFFILIATES[k].promo.toUpperCase() === c || k.toUpperCase() === c);
}

/** The price after a partner's discount. */
export const discountedPrice = (price: number, ref: string | undefined, plan: "single" | "pack10") =>
  ref && Object.prototype.hasOwnProperty.call(AFFILIATES, ref) ? Math.max(0, price - AFFILIATES[ref].discount[plan]) : price;

export const isAffiliate = (code: string | undefined | null): code is string =>
  Boolean(code && Object.prototype.hasOwnProperty.call(AFFILIATES, code));
