// All prices in Tanzanian Shillings (TZS).
// Change the numbers here and the whole site updates.

export type Lang = "sw" | "en";
export type LanguageChoice = "sw" | "en" | "both";
export type Plan = "single" | "pack10";

export const PRICES = {
  // One CV costs the same in any language. "both" = the same CV in Kiswahili AND English.
  single: { sw: 5_000, en: 5_000, both: 5_000 },
  pack10: 30_000,
} as const;

export const SINGLE_PRICE = PRICES.single.sw;

export const PACK_SIZE = 10;

export function priceFor(plan: Plan, language: LanguageChoice): number {
  if (plan === "pack10") return PRICES.pack10;
  return PRICES.single[language];
}

export function langsFor(language: LanguageChoice): Lang[] {
  return language === "both" ? ["sw", "en"] : [language];
}

export function formatTZS(amount: number): string {
  return `TZS ${amount.toLocaleString("en-US")}`;
}
