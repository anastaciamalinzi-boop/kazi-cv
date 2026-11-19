"use client";
/* eslint-disable react-hooks/set-state-in-effect -- we restore saved browser data / load the order when the page opens */
// Remembers whether the visitor wants the website in Kiswahili or English.
import { createContext, useContext, useEffect, useState } from "react";
import { t, type Dict, type UiLang } from "@/lib/i18n";

const Ctx = createContext<{ lang: UiLang; setLang: (l: UiLang) => void; d: Dict }>({
  lang: "sw",
  setLang: () => {},
  d: t.sw,
});

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<UiLang>("sw");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("ui-lang");
      if (saved === "en" || saved === "sw") setLangState(saved);
    } catch {}
  }, []);

  const setLang = (l: UiLang) => {
    setLangState(l);
    document.documentElement.lang = l;
    try {
      localStorage.setItem("ui-lang", l);
    } catch {}
  };

  return <Ctx.Provider value={{ lang, setLang, d: t[lang] as Dict }}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);

export function LangToggle() {
  const { lang, setLang } = useLang();
  return (
    <div className="inline-flex rounded-full border border-line bg-white p-0.5 text-xs font-semibold">
      {(["sw", "en"] as const).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          className={`rounded-full px-3 py-1.5 transition ${lang === l ? "bg-ink text-white" : "text-muted hover:text-ink"}`}
          aria-pressed={lang === l}
        >
          {l === "sw" ? "SW" : "EN"}
        </button>
      ))}
    </div>
  );
}
