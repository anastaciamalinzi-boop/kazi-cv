"use client";
/* eslint-disable react-hooks/set-state-in-effect -- we restore saved browser data / load the order when the page opens */
// Remembers whether the visitor wants the website in Kiswahili or English.
import { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import { t, type Dict, type UiLang } from "@/lib/i18n";

const Ctx = createContext<{ lang: UiLang; setLang: (l: UiLang) => void; d: Dict }>({
  lang: "sw",
  setLang: () => {},
  d: t.sw,
});

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<UiLang>("sw");

  const router = useRouter();

  useEffect(() => {
    try {
      const saved = localStorage.getItem("ui-lang");
      if (saved === "en" || saved === "sw") {
        setLangState(saved);
        document.cookie = `ui-lang=${saved}; path=/; max-age=31536000; samesite=lax`;
      }
    } catch {}
  }, []);

  const setLang = (l: UiLang) => {
    setLangState(l);
    document.documentElement.lang = l;
    try {
      localStorage.setItem("ui-lang", l);
    } catch {}
    // Pages drawn on the server (dashboard, partner report) read the language from this cookie.
    document.cookie = `ui-lang=${l}; path=/; max-age=31536000; samesite=lax`;
    if (/^\/(admin|washirika)/.test(window.location.pathname)) router.refresh();
  };

  return <Ctx.Provider value={{ lang, setLang, d: t[lang] as Dict }}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);

export function LangToggle() {
  const { lang, setLang } = useLang();
  return (
    <div className="inline-flex rounded-full border border-line bg-card p-0.5 text-xs font-semibold">
      {(["sw", "en"] as const).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          className={`rounded-full px-3 py-1.5 transition ${lang === l ? "bg-fg text-paper" : "text-muted hover:text-fg"}`}
          aria-pressed={lang === l}
        >
          {l === "sw" ? "SW" : "EN"}
        </button>
      ))}
    </div>
  );
}

/** Light / dark mode switch. Follows the phone's setting until the visitor picks one. */
export function ThemeToggle() {
  const toggle = () => {
    const dark = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", dark);
    try {
      localStorage.setItem("pk_theme", dark ? "dark" : "light");
    } catch {}
  };
  return (
    <button
      onClick={toggle}
      aria-label="Light / dark mode"
      title="Light / dark mode"
      className="grid h-9 w-9 place-items-center rounded-full border border-line bg-card text-muted transition hover:text-fg"
    >
      <Sun className="hidden h-4 w-4 dark-only" />
      <Moon className="h-4 w-4 light-only" />
    </button>
  );
}
