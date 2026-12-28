// The dashboard's own manifest, so "Add to Home Screen" on the dashboard opens the dashboard
// (not the public home page). The public site keeps its manifest in src/app/manifest.ts.
import type { MetadataRoute } from "next";

export function GET() {
  const manifest: MetadataRoute.Manifest = {
    id: "/admin",
    name: "Pata Ajira Dashboard",
    short_name: "PA Dashboard",
    description: "Pata Ajira: mauzo, wageni, kazi na washirika.",
    start_url: "/admin",
    scope: "/admin",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0b6e4f",
    icons: [
      { src: "/brand/pata-kazi-mark-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/pata-kazi-profile-picture.png", sizes: "1080x1080", type: "image/png", purpose: "maskable" },
    ],
  };
  return new Response(JSON.stringify(manifest), {
    headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=3600" },
  });
}
