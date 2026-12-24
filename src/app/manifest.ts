// Lets people add Pata Ajira to their phone's home screen, with the logo as the app icon.
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pata Ajira",
    short_name: "Pata Ajira",
    description: "Pata kazi nzuri, kwa kutumia CV sahihi.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0b6e4f",
    icons: [
      { src: "/brand/pata-kazi-mark-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/pata-kazi-profile-picture.png", sizes: "1080x1080", type: "image/png", purpose: "maskable" },
    ],
  };
}
