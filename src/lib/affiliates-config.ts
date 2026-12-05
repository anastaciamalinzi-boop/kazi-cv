// Partners who earn a commission on sales from their link.
// To add a partner: add a line here, e.g.  mwanzo: { name: "Mwanzo TV", commission: 0.3 },
// Their link becomes  https://<your-site>/mwanzo
// Codes: lowercase letters and numbers only.
export const AFFILIATES: Record<string, { name: string; commission: number }> = {
  hamasika: { name: "Hamasika TV", commission: 0.5 },
};

// Taken off each sale before the partner's share is worked out (AI, hosting and other costs).
// Example: a TZS 4,900 CV -> (4,900 - 900) x 50% = TZS 2,000 for the partner.
export const COST_DEDUCTION: Record<"single" | "pack10", number> = { single: 900, pack10: 900 };

export const commissionFor = (code: string, plan: "single" | "pack10", amount: number) =>
  Math.round(Math.max(0, amount - COST_DEDUCTION[plan]) * AFFILIATES[code].commission);

export const REF_COOKIE = "pk_ref";
export const REF_DAYS = 30; // a sale counts for the partner if the customer pays within 30 days of clicking

export const isAffiliate = (code: string | undefined | null): code is string =>
  Boolean(code && Object.prototype.hasOwnProperty.call(AFFILIATES, code));
