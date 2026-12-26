"use client";
// Site footer: business identity, WhatsApp support, and the privacy and terms pages.
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { Logo } from "./Header";
import { useLang } from "./LangProvider";
import { BUSINESS } from "@/lib/legal";
import { waDisplay, waLink } from "@/lib/contact";

export function Footer() {
  const { d } = useLang();
  const F = d.legalFooter;
  const wa = waLink();
  return (
    <footer className="border-t border-line bg-card pb-24 pt-8 sm:pb-8 print:hidden">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 text-sm text-muted sm:grid-cols-[1fr_auto] sm:items-start">
        <div>
          <Logo />
          <p className="mt-3 max-w-md">{F.by.replace("{business}", BUSINESS)}</p>
          <p className="mt-1">{d.footer}</p>
        </div>
        <div className="flex flex-col gap-2 sm:items-end">
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-semibold text-fg hover:text-brand">
              <MessageCircle className="h-4 w-4 text-brand" /> {F.support}: {waDisplay()}
            </a>
          )}
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <Link href="/faragha" className="underline-offset-4 hover:text-fg hover:underline">{F.privacy}</Link>
            <Link href="/masharti" className="underline-offset-4 hover:text-fg hover:underline">{F.terms}</Link>
            <Link href="/#faq" className="underline-offset-4 hover:text-fg hover:underline">{d.nav.faq}</Link>
          </div>
          <p className="text-xs">© 2026 {BUSINESS}</p>
        </div>
      </div>
    </footer>
  );
}

/** "If money was taken but…" help line with a WhatsApp link (shown where payments or CV writing fail). */
export function PaymentHelp({ orderId }: { orderId?: string }) {
  const { d } = useLang();
  const F = d.legalFooter;
  const wa = waLink(orderId ? F.waMessage.replace("{order}", orderId) : undefined);
  return (
    <p className="mx-auto mt-4 max-w-md text-xs leading-relaxed text-muted">
      {F.paidNoCv}{" "}
      {wa ? (
        <a href={wa} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand underline underline-offset-2">
          {F.paidNoCvLink}
        </a>
      ) : (
        F.paidNoCvLink
      )}{" "}
      <Link href="/masharti" className="underline underline-offset-2">{F.terms}</Link>
    </p>
  );
}
