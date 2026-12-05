"use client";
// "My CVs": customers enter their order code to get back to their paid CVs.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, FolderOpen } from "lucide-react";
import { Header } from "@/components/Header";
import { useLang } from "@/components/LangProvider";
import { track } from "@/lib/track-client";

export default function Retrieve() {
  const { d } = useLang();
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState(false);

  function open() {
    const c = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!/^(PK|KC)[A-Z0-9]{16}$/.test(c)) return setError(true);
    track("retrieve");
    router.push(`/tengeneza?order=${c}`);
  }

  return (
    <>
      <Header minimal />
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-16">
        <div className="rounded-3xl border border-line bg-white p-8 text-center shadow-sm">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-soft text-brand">
            <FolderOpen className="h-6 w-6" />
          </div>
          <h1 className="mt-5 text-2xl font-extrabold tracking-tight">{d.retrieve.title}</h1>
          <p className="mt-2 text-muted">{d.retrieve.sub}</p>
          <input
            value={code}
            onChange={(e) => { setCode(e.target.value); setError(false); }}
            onKeyDown={(e) => e.key === "Enter" && open()}
            placeholder={d.retrieve.ph}
            autoCapitalize="characters"
            className="mt-6 w-full rounded-xl border border-line px-4 py-3 text-center font-mono text-lg uppercase tracking-wider outline-none focus:border-brand focus:ring-4 focus:ring-brand/10"
          />
          {error && <p className="mt-2 text-sm text-red-600">{d.retrieve.bad}</p>}
          <button onClick={open} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink py-3.5 font-semibold text-white hover:bg-brand">
            {d.retrieve.btn} <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </main>
    </>
  );
}
