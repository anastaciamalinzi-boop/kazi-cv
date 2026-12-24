// Search-engine details for /rudi (the page itself runs in the browser, so they live here).
import { pageMeta } from "@/lib/site";

export const metadata = { title: "CV zangu · Pata Ajira", ...pageMeta("/rudi", "CV zangu · Pata Ajira") };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
