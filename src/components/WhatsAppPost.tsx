"use client";
// Owner's dashboard: today's ready-made WhatsApp post. Copy → paste into the WhatsApp Channel → send.
import { useState, useTransition } from "react";
import { Check, Copy, MessageCircle } from "lucide-react";

type Labels = { title: string; help: string; copy: string; copied: string; open: string; none: string; markedNote: string };

export function WhatsAppPost({ text, ids, L, countLabel, markPosted }: { text: string; ids: string[]; L: Labels; countLabel: string; markPosted: (ids: string[]) => Promise<void> }) {
  const [copied, setCopied] = useState(false);
  const [, start] = useTransition();

  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    // Remember these jobs as posted, so tomorrow's post only has new ones.
    start(() => markPosted(ids));
  }

  return (
    <section className="mt-10 rounded-3xl bg-card p-6 ring-1 ring-line">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
            <MessageCircle className="h-5 w-5 text-brand" /> {L.title}
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-muted">{L.help}</p>
        </div>
        {ids.length > 0 && <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand">{countLabel}</span>}
      </div>
      {ids.length === 0 ? (
        <p className="mt-4 text-sm text-muted">{L.none}</p>
      ) : (
        <>
          <pre className="mt-4 max-h-96 overflow-auto whitespace-pre-wrap rounded-2xl bg-paper p-4 font-sans text-sm leading-relaxed ring-1 ring-line">{text}</pre>
          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={copy} className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark">
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? L.copied : L.copy}
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(text)}`}
              target="_blank"
              rel="noreferrer"
              onClick={() => start(() => markPosted(ids))}
              className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-2.5 text-sm font-semibold hover:border-fg/30"
            >
              <MessageCircle className="h-4 w-4" /> {L.open}
            </a>
          </div>
          {copied && <p className="mt-3 text-xs text-muted">{L.markedNote}</p>}
        </>
      )}
    </section>
  );
}
