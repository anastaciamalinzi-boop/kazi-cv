// Builds the daily WhatsApp post (in Kiswahili) from the newest jobs that haven't been posted yet.
// Each job links to Pata Ajira, where the reader can make a CV for that advert.
import type { Job } from "./jobs";
import { MULTI_REGION, OUTSIDE_TZ, UNKNOWN_REGION } from "./regions";

const DAYS = ["Jumapili", "Jumatatu", "Jumanne", "Jumatano", "Alhamisi", "Ijumaa", "Jumamosi"];
const MONTHS = ["Januari", "Februari", "Machi", "Aprili", "Mei", "Juni", "Julai", "Agosti", "Septemba", "Oktoba", "Novemba", "Desemba"];
const NUM = ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣", "🔟"];
export const MAX_PER_POST = 10;

function tzToday(now: Date) {
  const s = now.toLocaleDateString("en-CA", { timeZone: "Africa/Dar_es_Salaam" }); // YYYY-MM-DD
  const [y, m, d] = s.split("-").map(Number);
  return { iso: s, y, m, d, dow: new Date(Date.UTC(y, m - 1, d)).getUTCDay() };
}
const shortDate = (iso: string) => {
  const [, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1].slice(0, 3)}`;
};

/** The jobs for today's post: not posted before, deadline not passed, newest first. */
export function pickJobs(jobs: Job[], posted: string[], now = new Date()) {
  const done = new Set(posted);
  const today = tzToday(now).iso;
  return jobs
    .filter((j) => !done.has(j.id) && (!j.deadline || j.deadline >= today))
    .sort((a, b) => b.postedAt.localeCompare(a.postedAt))
    .slice(0, MAX_PER_POST);
}

export function buildPost(jobs: Job[], origin: string, now = new Date()) {
  const t = tzToday(now);
  const site = origin.replace(/^https?:\/\//, "");
  const lines = [`*🔔 NAFASI MPYA ZA KAZI*`, `${DAYS[t.dow]}, ${t.d} ${MONTHS[t.m - 1]} ${t.y}`, ""];
  jobs.forEach((j, i) => {
    const where = j.region === OUTSIDE_TZ ? "Nje ya Tanzania" : j.region === MULTI_REGION ? "Mikoa mbalimbali" : j.region === UNKNOWN_REGION ? "" : j.region;
    const info = [where && `📍 ${where}`, j.deadline && `⏳ Mwisho: ${shortDate(j.deadline)}`, j.positions > 1 && `👥 Nafasi ${j.positions}`].filter(Boolean).join(" · ");
    lines.push(`${NUM[i] ?? `${i + 1}.`} *${j.title}*${j.company ? ` – ${j.company}` : ""}`);
    if (info) lines.push(info);
    lines.push(`👉 ${origin}/tengeneza?job=${j.id}&utm_source=WhatsApp`, "");
  });
  lines.push(
    `✍️ *Unaomba moja ya kazi hizi?* Bofya kiungo cha kazi hiyo, na upate CV ya kitaalamu iliyoandikwa kwa ajili ya tangazo hilo hilo, kwa Kiswahili au Kiingereza.`,
    "",
    `📋 Nafasi zote: ${origin}/kazi?utm_source=WhatsApp`,
    `*Pata Ajira* · ${site}`,
  );
  return lines.join("\n");
}
