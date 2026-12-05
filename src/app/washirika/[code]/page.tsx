// A partner's own report page (private link with a key, from the admin page).
import { Suspense } from "react";
import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { AffiliateReport } from "@/components/AffiliateReport";
import { AFFILIATES, COST_DEDUCTION, isAffiliate } from "@/lib/affiliates-config";
import { partnerKey } from "@/lib/affiliates";

export const metadata: Metadata = { title: "Ripoti ya mshirika · Pata Kazi", robots: { index: false, follow: false } };

type Props = { params: Promise<{ code: string }>; searchParams: Promise<{ key?: string }> };

async function PartnerContent({ params, searchParams }: Props) {
  const [{ code }, { key }] = await Promise.all([params, searchParams]);
  const expected = isAffiliate(code) ? partnerKey(code) : null;
  if (!expected || key !== expected) {
    return <p className="rounded-2xl bg-white p-6 ring-1 ring-line">Kiungo hiki si sahihi.</p>;
  }
  const a = AFFILIATES[code];
  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight">Karibu, {a.name}</h1>
      <p className="mb-8 mt-2 text-muted">
        Unapata {Math.round(a.commission * 100)}% ya kila mauzo yanayotoka kwenye kiungo chako (baada ya kutoa TZS {COST_DEDUCTION.single.toLocaleString("en-US")} ya gharama kwa kila mauzo), ikiwa mteja atalipa ndani ya siku 30 baada ya kubofya.
      </p>
      <AffiliateReport code={code} />
    </>
  );
}

export default function PartnerPage(props: Props) {
  return (
    <>
      <Header minimal />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-12">
        <Suspense fallback={<p className="text-muted">Inapakia…</p>}>
          <PartnerContent {...props} />
        </Suspense>
      </main>
    </>
  );
}
