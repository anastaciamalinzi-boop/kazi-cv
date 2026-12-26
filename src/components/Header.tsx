"use client";
import { formatTZS, SINGLE_PRICE } from "@/lib/pricing";
import { useEffect, useState } from "react";
import Link from "next/link";
import { AFFILIATES, isAffiliate } from "@/lib/affiliates-config";
import { currentPartner } from "@/lib/partner-client";
import { ArrowRight, FolderOpen, Menu, MessageCircle, X } from "lucide-react";
import { LangToggle, ThemeToggle, useLang } from "./LangProvider";
import { LogoMark } from "./LogoMark";

export function Logo() {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2 text-base font-extrabold tracking-tight sm:gap-2.5 sm:text-lg" aria-label="Pata Ajira">
      <LogoMark size={34} />
      <span className="whitespace-nowrap tracking-tight">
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
  const [open, setOpen] = useState(false);
  const links = [
    { href: "/kazi", label: d.nav.jobs },
    { href: "/#how", label: d.nav.how },
    { href: "/#designs", label: d.nav.designs },
    { href: "/#pricing", label: d.nav.pricing },
    { href: "/#faq", label: d.nav.faq },
  ];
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
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-4">
          <Logo />
          {!minimal && (
            <nav className="hidden items-center gap-7 text-sm font-medium text-fg/80 lg:flex">
              {links.map((l) => (
                <Link key={l.href} href={l.href} className="hover:text-brand">{l.label}</Link>
              ))}
            </nav>
          )}
          <div className="flex items-center gap-1.5 sm:gap-3">
            <Link href="/rudi" className="hidden items-center gap-1.5 text-sm font-medium text-muted hover:text-fg sm:inline-flex">
              <FolderOpen className="h-4 w-4" /> {d.nav.retrieve}
            </Link>
            {/* On the narrowest phones (under 340px) the dark-mode button is left out so the header fits. */}
            <span className="hidden min-[340px]:contents">
              <ThemeToggle />
            </span>
            <LangToggle />
            {!minimal && (
              <Link
                href="/tengeneza"
                className="hidden rounded-full border-2 border-fg px-4 py-1.5 text-sm font-semibold transition hover:bg-fg hover:text-paper sm:inline-block"
              >
                {d.nav.start}
              </Link>
            )}
            {!minimal && (
              <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                aria-expanded={open}
                aria-controls="mobile-menu"
                aria-label={open ? d.nav.close : d.nav.menu}
                className="grid h-10 w-10 place-items-center rounded-full ring-1 ring-line lg:hidden"
              >
                {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            )}
          </div>
        </div>
        {/* Phone and tablet menu */}
        {!minimal && open && (
          <nav id="mobile-menu" className="border-t border-line bg-card px-4 pb-5 pt-2 lg:hidden">
            <Link
              href="/rudi"
              onClick={() => setOpen(false)}
              className="mt-2 flex items-center gap-2 rounded-2xl bg-brand-soft px-4 py-3 font-semibold text-brand"
            >
              <FolderOpen className="h-5 w-5" /> {d.nav.retrieve}
              <span className="ml-auto text-xs font-normal text-fg/70">{d.nav.retrieveHint}</span>
            </Link>
            <ul className="mt-2 divide-y divide-line">
              {links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} onClick={() => setOpen(false)} className="block px-1 py-3 font-medium">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              href="/tengeneza"
              onClick={() => setOpen(false)}
              className="mt-3 flex items-center justify-center gap-2 rounded-full bg-fg py-3 font-semibold text-paper"
            >
              {d.nav.start} <ArrowRight className="h-4 w-4" />
            </Link>
          </nav>
        )}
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
