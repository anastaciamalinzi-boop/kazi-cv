// Search-engine details for /kazi (the page itself runs in the browser, so they live here).
import { pageMeta } from "@/lib/site";

export const metadata = { title: "Nafasi za kazi · Pata Ajira", ...pageMeta("/kazi", "Nafasi za kazi · Pata Ajira") };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
