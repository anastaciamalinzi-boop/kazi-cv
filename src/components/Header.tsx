"use client";
import Link from "next/link";
import { LangToggle, useLang } from "./LangProvider";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-extrabold tracking-tight text-lg">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand text-white text-sm">K</span>
      <span>
        Kazi<span className="text-brand">CV</span>
      </span>
    </Link>
  );
}

export function Header({ minimal = false }: { minimal?: boolean }) {
  const { d } = useLang();
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-paper/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Logo />
        <nav className="flex items-center gap-5 text-sm font-medium">
          {!minimal && (
            <div className="hidden items-center gap-6 text-muted md:flex">
              <Link href="/#how" className="hover:text-ink">{d.nav.how}</Link>
              <Link href="/#pricing" className="hover:text-ink">{d.nav.pricing}</Link>
              <Link href="/#faq" className="hover:text-ink">{d.nav.faq}</Link>
            </div>
          )}
          <LangToggle />
          {!minimal && (
            <Link
              href="/tengeneza"
              className="hidden rounded-full bg-ink px-4 py-2 text-white transition hover:bg-brand sm:inline-block"
            >
              {d.nav.start}
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
