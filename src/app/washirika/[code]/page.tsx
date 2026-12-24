// A partner's own report page (private link with a key, from the admin page).
import { Suspense } from "react";
import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { AffiliateReport } from "@/components/AffiliateReport";
import { AFFILIATES, COST_DEDUCTION, isAffiliate } from "@/lib/affiliates-config";
import { partnerKey } from "@/lib/affiliates";
import { formatTZS } from "@/lib/pricing";
import { adminLang, adminT } from "@/lib/admin-i18n";

export const metadata: Metadata = { title: "Ripoti ya mshirika · Pata Ajira", robots: { index: false, follow: false }, alternates: { canonical: null }, openGraph: null };

type Props = { params: Promise<{ code: string }>; searchParams: Promise<{ key?: string }> };

async function PartnerContent({ params, searchParams }: Props) {
  const [{ code }, { key }, lang] = await Promise.all([params, searchParams, adminLang()]);
  const L = adminT[lang];
  const expected = isAffiliate(code) ? partnerKey(code) : null;
  if (!expected || key !== expected) {
    return <p className="rounded-2xl bg-card p-6 ring-1 ring-line">{L.partnerBad}</p>;
  }
  const a = AFFILIATES[code];
  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight">{L.partnerWelcome(a.name)}</h1>
      <p className="mb-8 mt-2 text-muted">
        {L.partnerIntro(Math.round(a.commission * 100), formatTZS(COST_DEDUCTION.single))}
      </p>
      <AffiliateReport code={code} L={L} />
    </>
  );
}

export default function PartnerPage(props: Props) {
  return (
    <>
      <Header minimal />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-12">
        <Suspense fallback={<p className="text-muted">…</p>}>
          <PartnerContent {...props} />
        </Suspense>
      </main>
    </>
  );
}
