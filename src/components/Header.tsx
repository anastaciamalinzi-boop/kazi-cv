"use client";
import { formatTZS, SINGLE_PRICE } from "@/lib/pricing";
import { useEffect, useState } from "react";
import Link from "next/link";
import { AFFILIATES, isAffiliate } from "@/lib/affiliates-config";
import { currentPartner } from "@/lib/partner-client";
import { ArrowRight, FolderOpen, MessageCircle } from "lucide-react";
import { LangToggle, ThemeToggle, useLang } from "./LangProvider";
import { LogoMark } from "./LogoMark";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight" aria-label="Pata Ajira">
      <LogoMark size={34} />
      <span className="tracking-tight">
        PATA <span className="text-brand">AJIRA</span>
      </span>
    </Link>
  );
}

/** Name of the partner whose link this visitor came from (read from the cookie), if any. */
function usePartnerName() {
  const [partner, setPartner] = useState<(typeof AFFILIATES)[string] | null>(null);
  useEffect(() => {
    const code = currentPartner();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading a browser cookie once on load
    if (isAffiliate(code)) setPartner(AFFILIATES[code]);
  }, []);
  return partner;
}

export function Header({ minimal = false }: { minimal?: boolean }) {
  const { d } = useLang();
  const partner = usePartnerName();
  return (
    <>
      {!minimal && (
        <div className="bg-ink px-4 py-2.5 text-center text-[13px] text-white">
          {partner && <b className="mr-1 text-accent">{d.welcome.replace("{name}", partner.name)} 👋</b>}
          {partner && partner.discount.single > 0 ? d.partnerDeal.replace("{price}", formatTZS(SINGLE_PRICE - partner.discount.single)) : d.announce}{" "}
          <Link href="/tengeneza" className="inline-flex items-center gap-1 font-semibold underline underline-offset-4 hover:text-accent">
            {d.announceCta} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}
      <header className="sticky top-0 z-30 border-b border-line/70 bg-card/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <Logo />
          {!minimal && (
            <nav className="hidden items-center gap-7 text-sm font-medium text-fg/80 lg:flex">
              <Link href="/kazi" className="hover:text-brand">{d.nav.jobs}</Link>
              <Link href="/#how" className="hover:text-brand">{d.nav.how}</Link>
              <Link href="/#designs" className="hover:text-brand">{d.nav.designs}</Link>
              <Link href="/#pricing" className="hover:text-brand">{d.nav.pricing}</Link>
              <Link href="/#faq" className="hover:text-brand">{d.nav.faq}</Link>
            </nav>
          )}
          <div className="flex items-center gap-2 sm:gap-3">
            <Link href="/rudi" className="hidden items-center gap-1.5 text-sm font-medium text-muted hover:text-fg sm:inline-flex">
              <FolderOpen className="h-4 w-4" /> {d.nav.retrieve}
            </Link>
            <ThemeToggle />
            <LangToggle />
            {!minimal && (
              <Link
                href="/tengeneza"
                className="hidden rounded-full border-2 border-fg px-4 py-1.5 text-sm font-semibold transition hover:bg-fg hover:text-paper sm:inline-block"
              >
                {d.nav.start}
              </Link>
            )}
          </div>
        </div>
      </header>
    </>
  );
}

/** Floating WhatsApp help button. Shows only when NEXT_PUBLIC_WHATSAPP_NUMBER is set in Vercel. */
export function HelpButton() {
  const { d } = useLang();
  const number = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
  if (!number) return null;
  return (
    <a
      href={`https://wa.me/${number.replace(/\D/g, "")}`}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-fg px-5 py-3 text-sm font-semibold text-paper shadow-xl shadow-ink/20 transition hover:bg-brand print:hidden"
    >
      <MessageCircle className="h-4 w-4" /> {d.help}
    </a>
  );
}
