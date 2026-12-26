// /sitemap.xml: the public pages search engines should know about.
import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/kazi`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/tengeneza`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/rudi`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/faragha`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/masharti`, changeFrequency: "yearly", priority: 0.2 },
  ];
}
