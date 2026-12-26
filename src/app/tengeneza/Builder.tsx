"use client";
/* eslint-disable react-hooks/set-state-in-effect -- we restore saved browser data / load the order when the page opens */
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle, ArrowLeft, ArrowRight, Check, Copy, Download, FileText, Loader2, Lock, Plus,
  Briefcase, Camera, RefreshCw, Smartphone, Sparkles, Trash2, Upload,
} from "lucide-react";
import { Header } from "@/components/Header";
import { useLang } from "@/components/LangProvider";
import { PaymentHelp } from "@/components/Footer";
import { COLOURS, CV_COLOURS, CvDocument, LetterDocument, TEMPLATES, type CvColour, type PartialCv, type Template } from "@/components/CvDocument";
import type { CV } from "@/lib/cv-schema";
import { INDUSTRIES } from "@/lib/i18n";
import { device as deviceType, source as visitSource, track, visitorId } from "@/lib/track-client";
import { currentPartner } from "@/lib/partner-client";
import { AFFILIATES, affiliateForPromo, discountedPrice, isAffiliate } from "@/lib/affiliates-config";
import { formatTZS, langsFor, PACK_SIZE, priceFor, type Lang, type LanguageChoice, type Plan } from "@/lib/pricing";

type Target = { industry: string; company: string; role: string; jobDescription: string };
type Profile = { headline: string; summary: string };
type Preview = { fullName: string; phone: string; email: string; location: string; profiles: Partial<Record<Lang, Profile>> };
type JobInfo = { id: string; title: string; company: string; industry: string; url: string; summary: { sw: string; en: string }; requirements: string[]; freeEmail?: boolean };

/** Turns a saved preview (new or older format) into the new format. */
function normalizePreview(p: unknown): Preview | null {
  if (!p || typeof p !== "object") return null;
  const v = p as Preview & { lang?: Lang; headline?: string; summary?: string };
  if (v.profiles) return v;
  if (v.lang && v.summary) return { ...v, profiles: { [v.lang]: { headline: v.headline ?? "", summary: v.summary } } };
  return null;
}
type OrderView = {
  id: string;
  plan: Plan;
  language: LanguageChoice;
  amount: number;
  status: "pending" | "paid" | "failed";
  demo: boolean;
  phoneEnding: string;
  targets: Target[];
  preview: unknown;
  photo: string | null;
  results: Record<string, CV>;
};
type GenState = "idle" | "running" | "error" | "limit";
type PreviewState =
  | { status: "idle" | "loading" | "limit" | "failed" }
  | { status: "ready"; id: string; data: Preview; key: string };

const emptyTarget = (): Target => ({ industry: "", company: "", role: "", jobDescription: "" });
const targetOk = (t: Target) => Boolean(t.industry || t.company.trim() || t.role.trim());
const DRAFT_KEY = "kazicv-draft";
const TEMPLATE_KEY = "kazicv-template";
const COLOUR_KEY = "kazicv-colour";

const input =
  "w-full rounded-xl border border-line bg-card px-4 py-3 text-[15px] outline-none transition placeholder:text-muted/60 focus:border-brand focus:ring-4 focus:ring-brand/10";

const previewToCv = (p: Preview, lang: Lang): PartialCv => ({
  fullName: p.fullName,
  headline: p.profiles[lang]?.headline ?? "",
  summary: p.profiles[lang]?.summary ?? "",
  contact: { phone: p.phone, email: p.email, location: p.location, linkedin: "" },
});

/** Shrinks a photo to a 360x360 square JPEG in the browser (about 30-60 KB). */
async function squarePhoto(file: File): Promise<string> {
  const img = await createImageBitmap(file);
  const side = Math.min(img.width, img.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 360;
  canvas.getContext("2d")!.drawImage(img, (img.width - side) / 2, (img.height - side) / 3, side, side, 0, 0, 360, 360);
  return canvas.toDataURL("image/jpeg", 0.85);
}

export function Builder() {
  const { d, lang: uiLang } = useLang();
  const B = d.builder;
  const router = useRouter();
  const params = useSearchParams();
  const orderParam = params.get("order");
  const jobParam = params.get("job");

  const [step, setStep] = useState(0);
  const [cvText, setCvText] = useState("");
  const [plan, setPlan] = useState<Plan>(params.get("plan") === "pack10" ? "pack10" : "single");
  const [language, setLanguage] = useState<LanguageChoice>("sw");
  const [targets, setTargets] = useState<Target[]>([emptyTarget()]);
  const [template, setTemplateState] = useState<Template>("classic");
  const [colour, setColourState] = useState<CvColour>("green");
  const [photo, setPhoto] = useState<string | null>(null);
  const [showPhoto, setShowPhoto] = useState(true);
  const [job, setJob] = useState<JobInfo | null>(null);
  // The job link points to an advert that has closed (or no longer exists).
  const [jobClosed, setJobClosed] = useState<{ title: string; company: string } | null>(null);
  const [previewLang, setPreviewLang] = useState<Lang | null>(null);
  const [optIn, setOptIn] = useState(false);
  // Partner discount: applied automatically after a partner's link, or by typing their promo code.
  const [promoRef, setPromoRef] = useState<string | undefined>(undefined);
  const [promoText, setPromoText] = useState("");
  const [promoOpen, setPromoOpen] = useState(false);
  const [promoError, setPromoError] = useState(false);
  useEffect(() => {
    const code = currentPartner();
    if (isAffiliate(code) && AFFILIATES[code].discount.single > 0) setPromoRef(code);
  }, []);
  const applyPromo = () => {
    const ref = affiliateForPromo(promoText);
    setPromoError(!ref);
    if (ref) setPromoRef(ref);
  };

  // Analytics: someone opened the CV builder.
  useEffect(() => {
    if (!orderParam) track("builder_start");
  }, [orderParam]);
  const [phone, setPhone] = useState("");
  const [preview, setPreview] = useState<PreviewState>({ status: "idle" });
  const [order, setOrder] = useState<OrderView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const setTemplate = (t: Template) => {
    setTemplateState(t);
    try { localStorage.setItem(TEMPLATE_KEY, t); } catch {}
  };
  const setColour = (c: CvColour) => {
    setColourState(c);
    track("cv_colour", { colour: c });
    try { localStorage.setItem(COLOUR_KEY, c); } catch {}
  };

  // Restore an unfinished draft and the chosen design.
  useEffect(() => {
    try {
      const tpl = localStorage.getItem(TEMPLATE_KEY) as Template | null;
      if (tpl && TEMPLATES.includes(tpl)) setTemplateState(tpl);
      const col = localStorage.getItem(COLOUR_KEY) as CvColour | null;
      if (col && COLOURS.includes(col)) setColourState(col);
      if (orderParam) return;
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const draft = JSON.parse(raw);
        if (typeof draft.cvText === "string") setCvText(draft.cvText);
        if (Array.isArray(draft.targets) && draft.targets.length) setTargets(draft.targets);
        if (["sw", "en", "both"].includes(draft.language)) setLanguage(draft.language);
        if (typeof draft.photo === "string" && draft.photo.startsWith("data:image/jpeg")) setPhoto(draft.photo);
      }
    } catch {}
  }, [orderParam]);

  // Opened from a job listing (?job=...): fill in the target from that advert.
  useEffect(() => {
    if (!jobParam || orderParam) return;
    fetch(`/api/jobs/${jobParam}`)
      .then(async (r) => {
        if (r.ok) return r.json();
        if (r.status === 410 || r.status === 404) {
          const b = await r.json().catch(() => ({}));
          setJobClosed({ title: b.title ?? "", company: b.company ?? "" });
          track("job_link_closed");
        }
        return null;
      })
      .then((j: JobInfo | null) => {
        if (!j) return;
        setJob(j);
        track("job_cv_start");
        setPlan("single");
        const desc = [
          j.summary.en,
          j.requirements.length ? `Key requirements:\n${j.requirements.map((r) => `- ${r}`).join("\n")}` : "",
          `Full advert: ${j.url}`,
        ].filter(Boolean).join("\n\n");
        setTargets([{ industry: j.industry, company: j.company, role: j.title, jobDescription: desc }]);
      })
      .catch(() => {});
  }, [jobParam, orderParam]);

  useEffect(() => {
    if (orderParam) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ cvText, targets, language, photo }));
    } catch {
      try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ cvText, targets, language })); } catch {}
    }
  }, [cvText, targets, language, photo, orderParam]);

  // Load an existing order from the link (?order=...).
  const loadOrder = useCallback(async (id: string) => {
    const res = await fetch(`/api/orders/${id}`, { cache: "no-store" });
    if (!res.ok) {
      setNotFound(true);
      return null;
    }
    const o = (await res.json()) as OrderView;
    setOrder(o);
    return o;
  }, []);

  useEffect(() => {
    if (!orderParam) return;
    loadOrder(orderParam).then((o) => {
      if (!o) return;
      setStep(o.status === "paid" ? 3 : 2);
    });
  }, [orderParam, loadOrder]);

  // While waiting for payment, check every 3 seconds.
  useEffect(() => {
    if (!order || order.status !== "pending") return;
    const timer = setInterval(async () => {
      const o = await loadOrder(order.id);
      if (o?.status === "paid") {
        setStep(3);
        window.scrollTo({ top: 0, behavior: "smooth" });
        try { localStorage.removeItem(DRAFT_KEY); } catch {}
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [order, loadOrder]);

  // Free preview: written when the customer reaches step 3 (and again only if their details changed).
  const previewKey = JSON.stringify([cvText, targets[0], language]);
  useEffect(() => {
    if (step !== 2 || order) return;
    if (preview.status === "loading") return;
    if (preview.status === "ready" && preview.key === previewKey) return;
    if (preview.status === "limit") return;
    setPreview({ status: "loading" });
    fetch("/api/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cvText, target: targets[0], language }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (res.status === 429) return setPreview({ status: "limit" });
        if (!res.ok) return setPreview({ status: "failed" });
        setPreview({ status: "ready", id: data.previewId, data: data.preview, key: previewKey });
        track("preview_viewed", { lang: language });
      })
      .catch(() => setPreview({ status: "failed" }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, previewKey, order]);

  const basePrice = priceFor(plan, language);
  const price = discountedPrice(basePrice, promoRef, plan);
  const go = (n: number) => {
    setError(null);
    setStep(n);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  async function pay() {
    setError(null);
    const digits = phone.replace(/\D/g, "").replace(/^255/, "").replace(/^0/, "");
    if (!/^[67]\d{8}$/.test(digits)) {
      setError(B.s4.badPhone);
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan,
          language,
          phone,
          cvText,
          targets: targets.filter(targetOk),
          previewId: preview.status === "ready" ? preview.id : undefined,
          photo: photo ?? undefined,
          vid: visitorId(),
          source: visitSource(),
          device: deviceType(),
          marketingOptIn: optIn,
          promo: promoRef ? AFFILIATES[promoRef].promo : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data.error === "bad_phone" ? B.s4.badPhone
          : data.error === "payments_unavailable" ? B.s4.unavailable
          : B.s4.requestFailed,
        );
        return;
      }
      router.replace(`/tengeneza?order=${data.id}`);
      await loadOrder(data.id);
    } finally {
      setBusy(false);
    }
  }

  async function retryPayment() {
    if (!order) return;
    track("pay_retry");
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/orders/${order.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "retryPayment" }),
    });
    setBusy(false);
    if (!res.ok) return setError(B.s4.requestFailed);
    const o = (await res.json()) as OrderView;
    setOrder(o);
    if (o.id !== order.id) router.replace(`/tengeneza?order=${o.id}`);
  }

  if (notFound) {
    return (
      <Shell>
        <div className="mx-auto max-w-md rounded-3xl border border-line bg-card p-8 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-accent" />
          <p className="mt-3 font-semibold">{B.notFound}</p>
          <Link href="/tengeneza" className="mt-6 inline-block rounded-full bg-fg px-5 py-2.5 text-sm font-semibold text-paper">
            {d.hero.cta}
          </Link>
        </div>
      </Shell>
    );
  }

  // What the preview shows: the free preview (before paying) or the saved one (after reload).
  const shownPreview: Preview | null = normalizePreview(order?.preview) ?? (preview.status === "ready" ? preview.data : null);
  const previewLangs = shownPreview ? (["sw", "en"] as Lang[]).filter((l) => shownPreview.profiles[l]) : [];
  const activePreviewLang: Lang = previewLang && previewLangs.includes(previewLang) ? previewLang : previewLangs[0] ?? "sw";
  const photoOn = photo ?? order?.photo ?? null;

  return (
    <Shell wide={step >= 2}>
      <Stepper step={step} labels={B.steps} />

      {step === 0 && (
        <Card title={B.s1.title} sub={B.s1.sub}>
          {jobClosed && !job && (
            <div role="status" className="mb-6 rounded-2xl bg-accent-soft p-4 text-sm">
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
                <div>
                  <p className="font-bold">{B.s1.jobClosedTitle}</p>
                  <p className="mt-1 text-fg/80">
                    {jobClosed.title
                      ? B.s1.jobClosedNamed.replace("{job}", [jobClosed.title, jobClosed.company].filter(Boolean).join(" – "))
                      : B.s1.jobClosedText}
                  </p>
                  <Link href="/kazi" className="mt-2 inline-block font-semibold text-brand underline underline-offset-2">
                    {B.s1.jobClosedLink}
                  </Link>
                  <p className="mt-2 text-xs text-muted">{B.s1.jobClosedStill}</p>
                </div>
              </div>
            </div>
          )}
          {job && (
            <div className="mb-6 rounded-2xl bg-brand-soft p-4 text-sm">
              <div className="flex items-start gap-3">
                <Briefcase className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
                <div>
                  <p className="font-semibold text-brand">{B.s1.jobIntro}</p>
                  <p className="font-bold">{job.title}{job.company ? ` · ${job.company}` : ""}</p>
                  {job.summary[uiLang] && <p className="mt-1 text-fg/70">{job.summary[uiLang]}</p>}
                  <a href={job.url} target="_blank" rel="noreferrer" className="mt-2 inline-block font-semibold text-brand underline underline-offset-2">
                    {B.s1.jobAdvert}
                  </a>
                  {job.freeEmail && (
                    <p className="mt-3 flex items-start gap-2 rounded-xl bg-accent-soft px-3 py-2 text-xs font-medium text-fg/85">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#b86e0a]" /> {d.jobs.freeEmail}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
          <CvInput value={cvText} onChange={setCvText} />
          <PhotoInput value={photo} onChange={setPhoto} />
          <Nav onNext={() => {
              if (cvText.trim().length < 150) return setError(B.s1.tooShort);
              track("cv_added", { photo: photo ? "yes" : "no" });
              go(1);
            }} error={error} />
        </Card>
      )}

      {step === 1 && (
        <Card title={B.s2.title} sub={B.s2.sub}>
          {job && (
            <div className="mb-6 flex items-start gap-3 rounded-2xl bg-brand-soft p-4">
              <Briefcase className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
              <div className="text-sm">
                <p className="font-semibold text-brand">{B.s2.jobBanner}</p>
                <p className="font-bold">{job.title} · {job.company}</p>
                <p className="mt-1 text-fg/70">{B.s2.jobNote}</p>
              </div>
            </div>
          )}
          <PlanToggle plan={plan} setPlan={(p) => { setPlan(p); if (p === "single") setTargets((ts) => [ts[0]]); }} />
          {plan === "pack10" && <p className="mb-4 rounded-xl bg-accent-soft px-4 py-3 text-sm">{B.s2.packHint}</p>}
          <div className="space-y-5">
            {targets.map((tg, i) => (
              <TargetForm
                key={i}
                index={i}
                showIndex={plan === "pack10"}
                value={tg}
                onChange={(v) => setTargets((ts) => ts.map((x, j) => (j === i ? v : x)))}
                onRemove={targets.length > 1 ? () => setTargets((ts) => ts.filter((_, j) => j !== i)) : undefined}
                uiLang={uiLang}
              />
            ))}
          </div>
          {plan === "pack10" && targets.length < PACK_SIZE && (
            <button
              onClick={() => setTargets((ts) => [...ts, emptyTarget()])}
              className="mt-4 inline-flex items-center gap-2 rounded-full border border-dashed border-brand/50 px-4 py-2 text-sm font-semibold text-brand hover:bg-brand-soft"
            >
              <Plus className="h-4 w-4" /> {B.s2.addTarget} ({targets.length}/{PACK_SIZE})
            </button>
          )}

          <div className="mt-8 border-t border-line pt-6">
            <p className="text-sm font-semibold">{B.s2.language}</p>
            <p className="text-xs text-muted">{B.s2.languageNote}</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {(["sw", "en", "both"] as const).map((l) => (
                <button
                  key={l}
                  onClick={() => setLanguage(l)}
                  className={`rounded-xl border-2 px-3 py-3 text-sm font-semibold transition ${
                    language === l ? "border-brand bg-brand-soft text-brand" : "border-line bg-card hover:border-fg/20"
                  }`}
                >
                  {d.langNames[l]}
                </button>
              ))}
            </div>
            {language === "both" && <p className="mt-2 text-xs text-muted">{B.s2.bothNote}</p>}
          </div>

          {error && <ErrorNote text={error} />}
          <div className="mt-8 flex items-center justify-between gap-3">
            <BackButton onClick={() => go(0)} />
            <button
              onClick={() => {
                const filled = targets.filter(targetOk);
                if (!filled.length) return setError(B.s2.needTarget);
                setTargets(filled);
                track("target_set", { plan, lang: language, from_job: job ? "yes" : "no" });
                go(2);
              }}
              className="inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3.5 font-semibold text-white shadow-lg shadow-brand/20 transition hover:bg-brand-dark"
            >
              <Sparkles className="h-4 w-4" /> {B.s2.nextPreview}
            </button>
          </div>
        </Card>
      )}

      {step === 2 && (
        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
          {/* Left: the free preview */}
          <div className="min-w-0">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{B.s3.title}</h1>
                <p className="mt-1 max-w-xl text-muted">{B.s3.sub}</p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <TemplatePicker value={template} onChange={setTemplate} label={B.s3.design} />
                {template !== "minimal" && <ColourPicker value={colour} onChange={setColour} />}
              </div>
            </div>
            {(previewLangs.length > 1 || photoOn) && (
              <div className="mb-4 flex flex-wrap items-center gap-2">
                {previewLangs.length > 1 &&
                  previewLangs.map((l) => (
                    <button
                      key={l}
                      onClick={() => setPreviewLang(l)}
                      className={`rounded-full px-4 py-2 text-sm font-semibold ${activePreviewLang === l ? "bg-brand text-white" : "bg-card text-muted ring-1 ring-line"}`}
                    >
                      {d.langNames[l]}
                    </button>
                  ))}
                {photoOn && <PhotoToggle on={showPhoto} setOn={setShowPhoto} label={B.s3.showPhoto} />}
              </div>
            )}

            {shownPreview ? (
              <div className="relative max-h-[760px] overflow-hidden rounded-lg">
                <CvDocument
                  cv={previewToCv(shownPreview, activePreviewLang)}
                  lang={activePreviewLang}
                  template={template}
                  colour={colour}
                  photo={showPhoto ? photoOn : null}
                  locked
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-paper via-paper/80 to-transparent" />
                <div className="absolute inset-x-0 bottom-8 flex justify-center">
                  <span className="inline-flex items-center gap-2 rounded-full bg-fg px-4 py-2 text-sm font-semibold text-paper shadow-lg">
                    <Lock className="h-4 w-4" /> {B.s3.unlockTitle}
                  </span>
                </div>
              </div>
            ) : preview.status === "loading" ? (
              <WritingCard title={B.s3.loading} sub={B.s3.loadingSub} />
            ) : (
              <div className="rounded-3xl border border-line bg-card p-8">
                <AlertCircle className="h-7 w-7 text-accent" />
                <p className="mt-3 font-semibold">{preview.status === "limit" ? B.s3.limit : B.s3.failed}</p>
              </div>
            )}
            {!order && (
              <button onClick={() => go(1)} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-fg">
                <ArrowLeft className="h-4 w-4" /> {B.s3.edit}
              </button>
            )}
          </div>

          {/* Right: unlock & pay */}
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-3xl border border-line bg-card p-6 shadow-sm">
              {!order && (
                <>
                  <p className="text-lg font-extrabold">{B.s3.unlockTitle}</p>
                  <ul className="mt-3 space-y-2 text-sm">
                    {B.s3.unlockList.map((x) => (
                      <li key={x} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-brand" />{x}</li>
                    ))}
                  </ul>
                  <div className="mt-5 flex items-baseline justify-between border-t border-line pt-4">
                    <span className="text-sm text-muted">{plan === "pack10" ? d.pricing.pack : d.langNames[language]}</span>
                    <span className="text-right">
                      {price < basePrice && <span className="mr-2 text-base font-semibold text-muted line-through">{formatTZS(basePrice)}</span>}
                      <span className="text-3xl font-extrabold tracking-tight">{formatTZS(price)}</span>
                    </span>
                  </div>
                  {promoRef ? (
                    <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-brand">
                      <Check className="h-4 w-4" />
                      {B.s4.promoOk.replace("{off}", formatTZS(AFFILIATES[promoRef].discount[plan])).replace("{name}", AFFILIATES[promoRef].name)}
                    </p>
                  ) : !promoOpen ? (
                    <button type="button" onClick={() => setPromoOpen(true)} className="mt-2 text-sm font-semibold text-brand underline underline-offset-4">
                      {B.s4.promoAsk}
                    </button>
                  ) : (
                    <div className="mt-3">
                      <div className="flex gap-2">
                        <input
                          className={input}
                          placeholder={B.s4.promoPh}
                          value={promoText}
                          autoCapitalize="characters"
                          onChange={(e) => {
                            setPromoText(e.target.value);
                            setPromoError(false);
                          }}
                          onKeyDown={(e) => e.key === "Enter" && applyPromo()}
                        />
                        <button type="button" onClick={applyPromo} className="shrink-0 rounded-xl border-2 border-fg px-4 text-sm font-semibold hover:bg-fg hover:text-paper">
                          {B.s4.promoApply}
                        </button>
                      </div>
                      {promoError && <p className="mt-1.5 text-sm text-red-600">{B.s4.promoBad}</p>}
                    </div>
                  )}
                  <label className="mb-2 mt-5 block text-sm font-semibold">{B.s4.phone}</label>
                  <div className="flex gap-2">
                    <span className="grid place-items-center rounded-xl border border-line bg-paper px-3 text-sm font-semibold text-muted">+255</span>
                    <input
                      className={input}
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder={B.s4.phonePh}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && pay()}
                    />
                  </div>
                  <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-fg/75">
                    <input type="checkbox" checked={optIn} onChange={(e) => setOptIn(e.target.checked)} className="mt-0.5 h-4 w-4 accent-brand" />
                    {B.s4.optIn}
                  </label>
                  {error && <ErrorNote text={error} />}
                  <button
                    onClick={pay}
                    disabled={busy}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-brand py-3.5 font-semibold text-white shadow-lg shadow-brand/20 hover:bg-brand-dark disabled:opacity-60"
                  >
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
                    {B.s4.pay} {formatTZS(price)}
                  </button>
                  <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                    {["M-Pesa", "Mixx by Yas", "Airtel Money", "HaloPesa"].map((n) => (
                      <span key={n} className="rounded-full bg-paper px-2.5 py-1 text-[11px] font-semibold text-muted ring-1 ring-line">{n}</span>
                    ))}
                  </div>
                  <p className="mt-3 text-center text-xs text-muted">{B.s4.secure}</p>
                </>
              )}

              {order && order.status === "pending" && (
                <div className="py-4 text-center">
                  <div className="relative mx-auto grid h-20 w-20 place-items-center">
                    <span className="absolute inset-0 animate-ping rounded-full bg-brand/15" />
                    <span className="relative grid h-16 w-16 place-items-center rounded-full bg-brand text-white">
                      <Smartphone className="h-7 w-7" />
                    </span>
                  </div>
                  <p className="mt-5 text-lg font-extrabold">{B.s4.waiting}</p>
                  <p className="mx-auto mt-2 text-sm text-muted">
                    {B.s4.waitingSub} <b className="text-fg">…{order.phoneEnding}</b>. {B.s4.waitingSub2}
                  </p>
                  <p className="mt-3 text-2xl font-extrabold">{formatTZS(order.amount)}</p>
                  <p className="mt-5 inline-flex items-center gap-2 text-sm text-muted">
                    <Loader2 className="h-4 w-4 animate-spin" /> {B.s4.checking}
                  </p>
                  <div className="mt-5">
                    <button onClick={retryPayment} disabled={busy} className="text-sm font-semibold text-brand hover:underline">
                      {B.s4.retry}
                    </button>
                  </div>
                </div>
              )}

              {order && order.status === "failed" && (
                <div className="py-4 text-center">
                  <AlertCircle className="mx-auto h-10 w-10 text-red-500" />
                  <p className="mt-3 font-semibold">{B.s4.failed}</p>
                  <button
                    onClick={retryPayment}
                    disabled={busy}
                    className="mt-5 inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3 font-semibold text-white"
                  >
                    <RefreshCw className="h-4 w-4" /> {B.s4.retry}
                  </button>
                  {error && <ErrorNote text={error} />}
                  <PaymentHelp orderId={order.id} />
                </div>
              )}

              {order?.demo && <p className="mt-4 rounded-xl bg-accent-soft px-4 py-2 text-center text-xs font-semibold">{B.s4.demo}</p>}
            </div>
          </aside>
        </div>
      )}

      {step === 3 && order && (
        <Results order={order} setOrder={setOrder} template={template} setTemplate={setTemplate} colour={colour} setColour={setColour} showPhoto={showPhoto} setShowPhoto={setShowPhoto} />
      )}
    </Shell>
  );
}

/* ------------------------------ Results ------------------------------ */

function Results({
  order, setOrder, template, setTemplate, colour, setColour, showPhoto, setShowPhoto,
}: {
  order: OrderView;
  setOrder: (o: OrderView) => void;
  template: Template;
  setTemplate: (t: Template) => void;
  colour: CvColour;
  setColour: (c: CvColour) => void;
  showPhoto: boolean;
  setShowPhoto: (v: boolean) => void;
}) {
  const { d } = useLang();
  const S = d.builder.s5;
  const langs = langsFor(order.language);
  const [active, setActive] = useState({ index: 0, lang: langs[0] as Lang });
  const [view, setView] = useState<"cv" | "letter">("cv");
  const [gen, setGen] = useState<Record<string, GenState>>({});
  const [copied, setCopied] = useState(false);
  const started = useRef(new Set<string>());

  const run = useCallback(
    async (index: number, lang: Lang, regenerate = false) => {
      const key = `${index}-${lang}`;
      setGen((g) => ({ ...g, [key]: "running" }));
      try {
        const res = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId: order.id, index, lang, regenerate }),
        });
        const data = await res.json();
        if (!res.ok) {
          setGen((g) => ({ ...g, [key]: data.error === "too_many_attempts" ? "limit" : "error" }));
          return;
        }
        // Re-read the order from the server so CVs finished in parallel are all kept.
        const fresh = await fetch(`/api/orders/${order.id}`, { cache: "no-store" }).then((r) => r.json());
        setOrder(fresh);
        setGen((g) => ({ ...g, [key]: "idle" }));
        track("cv_ready", { lang, rewrite: regenerate ? "yes" : "no" });
      } catch {
        setGen((g) => ({ ...g, [key]: "error" }));
      }
    },
    [order.id, setOrder],
  );

  // Write any CVs that haven't been written yet, two at a time.
  useEffect(() => {
    const queue: [number, Lang][] = [];
    order.targets.forEach((_, i) =>
      langs.forEach((l) => {
        const key = `${i}-${l}`;
        if (!order.results[key] && !started.current.has(key)) queue.push([i, l]);
      }),
    );
    if (!queue.length) return;
    queue.forEach(([i, l]) => started.current.add(`${i}-${l}`));
    (async () => {
      const workers = Array.from({ length: Math.min(2, queue.length) }, async () => {
        while (queue.length) {
          const [i, l] = queue.shift()!;
          await run(i, l);
        }
      });
      await Promise.all(workers);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order.targets.length]);

  const key = `${active.index}-${active.lang}`;
  const cv = order.results[key];
  const state = gen[key] ?? (cv ? "idle" : "running");

  const [pdfBusy, setPdfBusy] = useState(false);
  // Downloads the PDF straight away (made on the server). If that fails, falls back to the print window.
  async function printPdf() {
    if (!cv || pdfBusy) return;
    const name = `${cv.fullName.replace(/\s+/g, "_")}_${view === "cv" ? "CV" : "Cover_Letter"}_${active.lang.toUpperCase()}`;
    track("download_pdf", { template, colour: template === "minimal" ? "none" : colour, lang: active.lang, doc: view, photo: showPhoto && order.photo ? "yes" : "no" });
    const area = document.getElementById("print-area");
    setPdfBusy(true);
    try {
      if (!area) throw new Error("no area");
      const css = Array.from(document.styleSheets)
        .map((sh) => {
          try {
            return Array.from(sh.cssRules).map((r) => r.cssText).join("\n");
          } catch {
            return "";
          }
        })
        .join("\n");
      const res = await fetch("/api/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order.id, html: area.innerHTML, css }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await res.blob());
      a.download = `${name}.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    } catch {
      const prev = document.title;
      document.title = name;
      window.print();
      document.title = prev;
    } finally {
      setPdfBusy(false);
    }
  }

  async function downloadWord() {
    if (!cv) return;
    const { cvToDocx } = await import("@/lib/docx-export");
    track("download_word", { lang: active.lang, photo: showPhoto && order.photo ? "yes" : "no" });
    const blob = await cvToDocx(cv, active.lang, showPhoto ? order.photo : null, template === "minimal" ? "#1f2937" : CV_COLOURS[colour].main);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${cv.fullName.replace(/\s+/g, "_")}_CV_${active.lang.toUpperCase()}.docx`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const targetLabel = (t: Target) => [t.company, t.role, t.industry].filter(Boolean).slice(0, 2).join(" · ");

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{S.title}</h1>
        <div className="rounded-2xl bg-card px-4 py-2.5 ring-1 ring-line">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">{S.orderCode}</p>
          <p className="font-mono text-lg font-bold tracking-wider">{order.id}</p>
        </div>
      </div>
      <p className="-mt-3 mb-6 text-sm text-muted">{S.orderCodeNote}</p>

      {order.targets.length > 1 && (
        <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {order.targets.map((t, i) => {
            const done = langs.every((l) => order.results[`${i}-${l}`]);
            return (
              <button
                key={i}
                onClick={() => setActive({ index: i, lang: active.lang })}
                className={`flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition ${
                  active.index === i ? "border-fg bg-fg text-paper" : "border-line bg-card hover:border-fg/30"
                }`}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {i + 1}. {targetLabel(t)}
              </button>
            );
          })}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {langs.length > 1 &&
              langs.map((l) => (
                <button
                  key={l}
                  onClick={() => setActive({ ...active, lang: l })}
                  className={`rounded-full px-4 py-2 text-sm font-semibold ${active.lang === l ? "bg-brand text-white" : "bg-card text-muted ring-1 ring-line"}`}
                >
                  {d.langNames[l]}
                </button>
              ))}
            <div className="ml-auto inline-flex rounded-full bg-card p-1 ring-1 ring-line">
              {(["cv", "letter"] as const).map((v) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  className={`rounded-full px-4 py-1.5 text-sm font-semibold ${view === v ? "bg-fg text-paper" : "text-muted"}`}
                >
                  {v === "cv" ? S.cv : S.letter}
                </button>
              ))}
            </div>
          </div>

          {cv && state !== "running" ? (
            <div id="print-area" className="overflow-x-auto">
              {view === "cv" ? (
                <CvDocument cv={cv} lang={active.lang} template={template} colour={colour} photo={showPhoto ? order.photo : null} />
              ) : (
                <LetterDocument cv={cv} />
              )}
            </div>
          ) : state === "running" ? (
            <WritingCard title={S.generating} sub={S.generatingSub} />
          ) : (
            <div className="rounded-3xl border border-line bg-card p-10 text-center">
              <AlertCircle className="mx-auto h-8 w-8 text-red-500" />
              <p className="mt-3 font-semibold">{state === "limit" ? S.tooMany : S.failed}</p>
              {state !== "limit" && (
                <button onClick={() => run(active.index, active.lang)} className="mt-5 rounded-full bg-fg px-5 py-2.5 text-sm font-semibold text-paper">
                  {S.tryAgain}
                </button>
              )}
              <PaymentHelp orderId={order.id} />
            </div>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-3xl border border-line bg-card p-4">
            {view === "cv" && (
              <div className="mb-4">
                <TemplatePicker value={template} onChange={setTemplate} label={S.design} full />
                {template !== "minimal" && (
                  <div className="mt-3">
                    <ColourPicker value={colour} onChange={setColour} full />
                  </div>
                )}
                {order.photo && (
                  <div className="mt-3">
                    <PhotoToggle on={showPhoto} setOn={setShowPhoto} label={S.showPhoto} />
                  </div>
                )}
              </div>
            )}
            <button
              onClick={printPdf}
              disabled={!cv || state === "running" || pdfBusy}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-brand py-3 font-semibold text-white hover:bg-brand-dark disabled:opacity-50"
            >
              {pdfBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} {S.pdf}
            </button>
            <button
              onClick={downloadWord}
              disabled={!cv || state === "running"}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-full border border-line py-3 font-semibold hover:border-fg/30 disabled:opacity-50"
            >
              <FileText className="h-4 w-4" /> {S.word}
            </button>
            {template !== "classic" && view === "cv" && <p className="mt-1.5 text-center text-[11px] text-muted">{S.wordNote}</p>}
            {view === "letter" && cv && (
              <button
                onClick={() => {
                  navigator.clipboard.writeText(cv.coverLetter);
                  track("copy_letter");
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-full border border-line py-3 font-semibold hover:border-fg/30"
              >
                <Copy className="h-4 w-4" /> {copied ? S.copied : S.copy}
              </button>
            )}
            <button
              onClick={() => run(active.index, active.lang, true)}
              disabled={!cv || state === "running"}
              className="mt-3 flex w-full items-center justify-center gap-2 py-1 text-sm font-semibold text-muted hover:text-fg disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" /> {S.regenerate}
            </button>
            {state === "limit" && cv && <p className="mt-1 text-center text-xs text-muted">{S.tooMany}</p>}
          </div>

          {cv && cv.tips.length > 0 && (
            <div className="rounded-3xl border border-accent/40 bg-accent-soft p-5">
              <p className="font-bold">{S.tips}</p>
              <p className="text-xs text-muted">{S.tipsNote}</p>
              <ul className="mt-3 space-y-2 text-sm">
                {cv.tips.map((t, i) => (
                  <li key={i} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />{t}</li>
                ))}
              </ul>
            </div>
          )}

          {order.plan === "pack10" && order.targets.length < PACK_SIZE && <AddTarget order={order} setOrder={setOrder} />}
        </aside>
      </div>
    </div>
  );
}

function AddTarget({ order, setOrder }: { order: OrderView; setOrder: (o: OrderView) => void }) {
  const { d, lang } = useLang();
  const S = d.builder.s5;
  const [tg, setTg] = useState<Target>(emptyTarget());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <div className="rounded-3xl border border-line bg-card p-4">
      <p className="font-bold">{S.addNow}</p>
      <p className="text-xs text-muted">
        {PACK_SIZE - order.targets.length} {S.packLeft}
      </p>
      <div className="mt-3 space-y-2">
        <IndustrySelect value={tg.industry} onChange={(v) => setTg({ ...tg, industry: v })} uiLang={lang} small />
        <input className={`${input} py-2 text-sm`} placeholder={d.builder.s2.companyPh} value={tg.company} onChange={(e) => setTg({ ...tg, company: e.target.value })} />
        <input className={`${input} py-2 text-sm`} placeholder={d.builder.s2.rolePh} value={tg.role} onChange={(e) => setTg({ ...tg, role: e.target.value })} />
        <textarea className={`${input} py-2 text-sm`} rows={3} placeholder={d.builder.s2.jdPh} value={tg.jobDescription} onChange={(e) => setTg({ ...tg, jobDescription: e.target.value })} />
      </div>
      {err && <ErrorNote text={err} />}
      <button
        disabled={busy}
        onClick={async () => {
          if (!targetOk(tg)) return setErr(d.builder.s2.needTarget);
          setBusy(true);
          const res = await fetch(`/api/orders/${order.id}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "addTarget", target: tg }),
          });
          setBusy(false);
          if (!res.ok) return setErr(d.builder.s1.errors.generic);
          setTg(emptyTarget());
          setErr(null);
          setOrder(await res.json());
        }}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-fg py-2.5 text-sm font-semibold text-paper disabled:opacity-60"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} {S.create}
      </button>
    </div>
  );
}

/* ------------------------------ Pieces ------------------------------ */

function PhotoToggle({ on, setOn, label }: { on: boolean; setOn: (v: boolean) => void; label: string }) {
  return (
    <button
      onClick={() => setOn(!on)}
      className="inline-flex items-center gap-2.5 rounded-full bg-card px-3 py-1.5 text-sm font-semibold ring-1 ring-line"
      role="switch"
      aria-checked={on}
    >
      <span className={`relative h-5 w-9 rounded-full transition ${on ? "bg-brand" : "bg-line"}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-card shadow transition ${on ? "left-[18px]" : "left-0.5"}`} />
      </span>
      {label}
    </button>
  );
}

function PhotoInput({ value, onChange }: { value: string | null; onChange: (v: string | null) => void }) {
  const { d } = useLang();
  const S = d.builder.s1;
  const ref = useRef<HTMLInputElement>(null);
  const [err, setErr] = useState(false);
  return (
    <div className="mt-6 flex items-center gap-4 rounded-2xl border border-line p-4">
      {value ? (
        // eslint-disable-next-line @next/next/no-img-element -- local preview of the chosen photo
        <img src={value} alt="" className="h-16 w-16 shrink-0 rounded-full object-cover ring-2 ring-brand/20" />
      ) : (
        <div className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-paper text-muted ring-1 ring-line">
          <Camera className="h-6 w-6" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{S.photo}</p>
        <p className="text-xs text-muted">{S.photoNote}</p>
        {err && <p className="mt-1 text-xs text-red-600">{S.photoBad}</p>}
        <div className="mt-2 flex gap-3 text-sm font-semibold">
          <button onClick={() => ref.current?.click()} className="text-brand hover:underline">
            {value ? S.photoChange : S.photoAdd}
          </button>
          {value && (
            <button onClick={() => onChange(null)} className="text-muted hover:text-red-600">
              {S.photoRemove}
            </button>
          )}
        </div>
      </div>
      <input
        ref={ref}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          if (!f.type.startsWith("image/")) return setErr(true);
          try {
            onChange(await squarePhoto(f));
            setErr(false);
          } catch {
            setErr(true);
          }
        }}
      />
    </div>
  );
}

function TemplatePicker({ value, onChange, label, full }: { value: Template; onChange: (t: Template) => void; label: string; full?: boolean }) {
  const { d } = useLang();
  return (
    <div className={full ? "" : "flex items-center gap-2"}>
      <p className={`text-xs font-semibold uppercase tracking-wider text-muted ${full ? "mb-2" : ""}`}>{label}</p>
      <div className={`inline-flex rounded-full bg-card p-1 ring-1 ring-line ${full ? "flex w-full" : ""}`}>
        {TEMPLATES.map((tpl) => (
          <button
            key={tpl}
            onClick={() => onChange(tpl)}
            className={`flex-1 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${value === tpl ? "bg-fg text-paper" : "text-muted hover:text-fg"}`}
          >
            {d.designs.names[tpl]}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Round colour swatches for the Classic and Modern designs. */
function ColourPicker({ value, onChange, full }: { value: CvColour; onChange: (c: CvColour) => void; full?: boolean }) {
  const { d } = useLang();
  const C = d.designs.colours;
  return (
    <div className={full ? "" : "flex items-center gap-2"} role="radiogroup" aria-label={C.label}>
      <p className={`text-xs font-semibold uppercase tracking-wider text-muted ${full ? "mb-2" : ""}`}>
        {C.label}
        {full && <span className="ml-1 font-normal normal-case tracking-normal">· {C.names[value]}</span>}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {COLOURS.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={value === c}
            aria-label={C.names[c]}
            title={C.names[c]}
            onClick={() => onChange(c)}
            className={`grid h-8 w-8 place-items-center rounded-full ring-offset-2 ring-offset-paper transition ${value === c ? "ring-2 ring-fg" : "hover:scale-110"}`}
            style={{ background: `linear-gradient(135deg, ${CV_COLOURS[c].main} 50%, ${CV_COLOURS[c].dark} 50%)` }}
          >
            {value === c && <Check className="h-4 w-4 text-white" />}
          </button>
        ))}
      </div>
    </div>
  );
}

function WritingCard({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="rounded-3xl border border-line bg-card p-8 sm:p-12">
      <div className="flex items-center gap-3">
        <Loader2 className="h-5 w-5 animate-spin text-brand" />
        <p className="font-semibold">{title}</p>
      </div>
      <p className="mt-1 pl-8 text-sm text-muted">{sub}</p>
      <div className="mt-8 animate-pulse space-y-3">
        <div className="h-6 w-1/2 rounded bg-line" />
        <div className="h-3 w-1/3 rounded bg-brand-soft" />
        <div className="h-px w-full bg-line" />
        {[100, 92, 96, 70, 0, 85, 90, 60, 0, 95, 80].map((w, i) =>
          w ? <div key={i} className="h-2.5 rounded bg-line" style={{ width: `${w}%` }} /> : <div key={i} className="h-3" />,
        )}
      </div>
    </div>
  );
}

function Shell({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <>
      <Header minimal />
      <main className={`mx-auto w-full flex-1 px-4 py-8 sm:py-12 ${wide ? "max-w-6xl" : "max-w-2xl"}`}>{children}</main>
    </>
  );
}

function Stepper({ step, labels }: { step: number; labels: readonly string[] }) {
  return (
    <ol className="mx-auto mb-8 flex max-w-2xl items-center gap-2">
      {labels.map((l, i) => (
        <li key={l} className="flex flex-1 flex-col gap-2">
          <div className={`h-1.5 rounded-full ${i <= step ? "bg-brand" : "bg-line"}`} />
          <span className={`hidden text-xs font-semibold sm:block ${i === step ? "text-fg" : "text-muted"}`}>
            {i + 1}. {l}
          </span>
        </li>
      ))}
    </ol>
  );
}

function Card({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-3xl border border-line bg-card p-6 shadow-sm sm:p-8">
      <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
      {sub && <p className="mt-1.5 text-muted">{sub}</p>}
      <div className="mt-6">{children}</div>
    </div>
  );
}

function ErrorNote({ text }: { text: string }) {
  return (
    <p className="mt-4 flex items-start gap-2 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-600">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {text}
    </p>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
  const { d } = useLang();
  return (
    <button onClick={onClick} className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-fg">
      <ArrowLeft className="h-4 w-4" /> {d.builder.back}
    </button>
  );
}

function Nav({ onBack, onNext, error }: { onBack?: () => void; onNext: () => void; error?: string | null }) {
  const { d } = useLang();
  return (
    <>
      {error && <ErrorNote text={error} />}
      <div className="mt-8 flex items-center justify-between">
        {onBack ? <BackButton onClick={onBack} /> : <span />}
        <button
          onClick={onNext}
          className="inline-flex items-center gap-2 rounded-full bg-fg px-6 py-3 font-semibold text-paper transition hover:bg-brand"
        >
          {d.builder.next} <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </>
  );
}

function CvInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { d } = useLang();
  const S = d.builder.s1;
  const [reading, setReading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handle(file: File) {
    setErr(null);
    setReading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/extract", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setErr(S.errors[data.error as keyof typeof S.errors] ?? S.errors.generic);
        return;
      }
      onChange(data.text);
    } catch {
      setErr(S.errors.generic);
    } finally {
      setReading(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          const f = e.dataTransfer.files[0];
          if (f) handle(f);
        }}
        className={`flex w-full flex-col items-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition ${
          drag ? "border-brand bg-brand-soft" : "border-line hover:border-brand/50 hover:bg-paper"
        }`}
      >
        {reading ? <Loader2 className="h-7 w-7 animate-spin text-brand" /> : <Upload className="h-7 w-7 text-brand" />}
        <span className="mt-3 font-semibold">{reading ? S.reading : S.upload}</span>
        <span className="mt-1 text-sm text-muted">{S.uploadHint}</span>
      </button>
      <input
        ref={fileRef}
        type="file"
        accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handle(f);
          e.target.value = "";
        }}
      />
      {err && <ErrorNote text={err} />}
      <div className="my-5 flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-muted">
        <span className="h-px flex-1 bg-line" /> {S.or} <span className="h-px flex-1 bg-line" />
      </div>
      <textarea
        className={`${input} min-h-[280px] font-doc text-sm leading-relaxed`}
        placeholder={S.placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <p className="mt-1.5 text-right text-xs text-muted">
        {value.length.toLocaleString()} {S.chars}
      </p>
    </div>
  );
}

function PlanToggle({ plan, setPlan }: { plan: Plan; setPlan: (p: Plan) => void }) {
  const { d } = useLang();
  return (
    <div className="mb-6 grid grid-cols-2 gap-2 rounded-2xl bg-paper p-1.5 ring-1 ring-line">
      {(["single", "pack10"] as const).map((p) => (
        <button
          key={p}
          onClick={() => setPlan(p)}
          className={`rounded-xl px-3 py-2.5 text-sm font-semibold transition ${plan === p ? "bg-card shadow-sm ring-1 ring-line" : "text-muted"}`}
        >
          {p === "single" ? d.builder.s2.single : d.builder.s2.pack}
          <span className="block text-xs font-medium text-muted">{formatTZS(priceFor(p, "sw"))}</span>
        </button>
      ))}
    </div>
  );
}

function IndustrySelect({ value, onChange, uiLang, small }: { value: string; onChange: (v: string) => void; uiLang: "sw" | "en"; small?: boolean }) {
  const { d } = useLang();
  return (
    <select className={`${input} ${small ? "py-2 text-sm" : ""} ${value ? "" : "text-muted/80"}`} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{d.builder.s2.industryPh}</option>
      {INDUSTRIES.map((i) => (
        <option key={i.en} value={i.en}>{i[uiLang]}</option>
      ))}
    </select>
  );
}

function TargetForm(props: {
  index: number;
  showIndex: boolean;
  value: Target;
  onChange: (t: Target) => void;
  onRemove?: () => void;
  uiLang: "sw" | "en";
}) {
  const { d } = useLang();
  const S = d.builder.s2;
  const v = props.value;
  return (
    <div className={props.showIndex ? "rounded-2xl border border-line p-4 sm:p-5" : ""}>
      {props.showIndex && (
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-bold">{S.targetN} {props.index + 1}</p>
          {props.onRemove && (
            <button onClick={props.onRemove} className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-red-600">
              <Trash2 className="h-3.5 w-3.5" /> {S.remove}
            </button>
          )}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-sm font-semibold">{S.industry}</label>
          <IndustrySelect value={v.industry} onChange={(x) => props.onChange({ ...v, industry: x })} uiLang={props.uiLang} />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-semibold">{S.company}</label>
          <input className={input} placeholder={S.companyPh} value={v.company} onChange={(e) => props.onChange({ ...v, company: e.target.value })} />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-semibold">{S.role}</label>
          <input className={input} placeholder={S.rolePh} value={v.role} onChange={(e) => props.onChange({ ...v, role: e.target.value })} />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-sm font-semibold">{S.jd}</label>
          <textarea className={`${input} min-h-[110px] text-sm`} placeholder={S.jdPh} value={v.jobDescription} onChange={(e) => props.onChange({ ...v, jobDescription: e.target.value })} />
        </div>
      </div>
    </div>
  );
}
