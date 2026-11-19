// All prices in Tanzanian Shillings (TZS).
// Change the numbers here and the whole site updates.

export type Lang = "sw" | "en";
export type LanguageChoice = "sw" | "en" | "both";
export type Plan = "single" | "pack10";

export const PRICES = {
  single: { sw: 10_000, en: 20_000, both: 15_000 },
  pack10: 50_000,
} as const;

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
