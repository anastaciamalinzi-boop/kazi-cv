import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { LegalPage } from "@/components/LegalPage";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = { title: "Masharti ya Matumizi · Pata Ajira", ...pageMeta("/masharti", "Masharti ya Matumizi · Pata Ajira") };

export default function Page() {
  return (
    <>
      <Header />
      <LegalPage doc="terms" />
    </>
  );
}
