import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { LegalPage } from "@/components/LegalPage";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = { title: "Sera ya Faragha · Pata Ajira", ...pageMeta("/faragha", "Sera ya Faragha · Pata Ajira") };

export default function Page() {
  return (
    <>
      <Header />
      <LegalPage doc="privacy" />
    </>
  );
}
