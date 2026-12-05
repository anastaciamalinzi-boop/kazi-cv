// Tanzania's regions, used to sort job listings. The five Zanzibar regions are grouped as "Zanzibar".
export const REGIONS = [
  "Dar es Salaam",
  "Arusha",
  "Dodoma",
  "Mwanza",
  "Mbeya",
  "Morogoro",
  "Tanga",
  "Kilimanjaro",
  "Zanzibar",
  "Pwani",
  "Geita",
  "Iringa",
  "Kagera",
  "Katavi",
  "Kigoma",
  "Lindi",
  "Manyara",
  "Mara",
  "Mtwara",
  "Njombe",
  "Rukwa",
  "Ruvuma",
  "Shinyanga",
  "Simiyu",
  "Singida",
  "Songwe",
  "Tabora",
] as const;

// Special values: jobs in several regions / not stated, and jobs outside Tanzania (these are hidden).
export const MULTI_REGION = "Mikoa mbalimbali";
export const UNKNOWN_REGION = "Haijabainishwa";
export const OUTSIDE_TZ = "Nje ya Tanzania";

export const ALL_REGION_VALUES = [...REGIONS, MULTI_REGION, UNKNOWN_REGION, OUTSIDE_TZ] as const;
export type Region = (typeof ALL_REGION_VALUES)[number];

export const regionLabel = (r: string, lang: "sw" | "en") => {
  if (lang === "en") {
    if (r === MULTI_REGION) return "Several regions";
    if (r === UNKNOWN_REGION) return "Not stated";
  }
  return r;
};
