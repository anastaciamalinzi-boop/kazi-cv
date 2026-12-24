// The site's main (official) address. Search engines, link previews and Snippe's payment
// notifications all use this one, whichever address a visitor happened to open.
import type { Metadata } from "next";

export const SITE_URL = "https://www.pataajira.co.tz";

const TITLE = "Pata Ajira: Pata kazi nzuri, kwa kutumia CV sahihi";
const DESCRIPTION =
  "Tengeneza CV ya kitaalamu kwa Kiswahili au Kiingereza, iliyolengwa kwa kampuni unayoiomba. Angalia Wasifu wako bure, kisha lipa TZS 4,900 kwa M-Pesa, Mixx by Yas, Airtel Money au HaloPesa.";

/** Canonical link + Open Graph details for one page (path like "/kazi"). */
export function pageMeta(path: string, title = TITLE): Metadata {
  return {
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: "Pata Ajira",
      locale: "sw_TZ",
      url: path,
      title,
      description: DESCRIPTION,
      // The share picture (src/app/opengraph-image.png), so every page shows it in WhatsApp/Facebook previews.
      images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "Pata Ajira: Pata kazi nzuri, kwa kutumia CV sahihi." }],
    },
  };
}

export const siteMetadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  ...pageMeta("/"),
};
