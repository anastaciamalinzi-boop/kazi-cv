// Turns the CV / cover letter on screen into a real PDF file that downloads straight away
// (instead of opening the browser's print window). The text stays selectable, so recruiters'
// systems can read it. Uses a small built-in Chrome on the server.
import { NextResponse } from "next/server";
import { z } from "zod";
import { getOrder } from "@/lib/store";

export const maxDuration = 60;

const Body = z.object({
  orderId: z.string().regex(/^[A-Z0-9]{8,20}$/),
  html: z.string().min(50).max(4_000_000), // the document's HTML (a photo makes it bigger)
  css: z.string().max(2_000_000),
});

async function launch() {
  const puppeteer = (await import("puppeteer-core")).default;
  if (process.env.VERCEL) {
    const chromium = (await import("@sparticuz/chromium")).default;
    return puppeteer.launch({
      args: await puppeteer.defaultArgs({ args: chromium.args, headless: "shell" }),
      executablePath: await chromium.executablePath(),
      headless: "shell",
    });
  }
  // On a computer: use the Chrome that is installed there.
  return puppeteer.launch({ executablePath: process.env.CHROME_PATH || "/opt/pw-browsers/chromium", headless: true, args: ["--no-sandbox"] });
}

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const { orderId, html, css } = parsed.data;

  // Only for paid orders, so the server isn't used as a free PDF maker.
  const order = await getOrder(orderId);
  if (!order || order.status !== "paid") return NextResponse.json({ error: "not_paid" }, { status: 403 });

  const origin = new URL(req.url).origin;
  const browser = await launch();
  try {
    const page = await browser.newPage();
    // Safety: the page may only load files from our own site (fonts) or inline data (the photo).
    await page.setRequestInterception(true);
    page.on("request", (r) => {
      const u = r.url();
      if (u.startsWith("data:") || u.startsWith("about:") || u.startsWith(origin + "/")) r.continue();
      else r.abort();
    });
    await page.setContent(
      `<!doctype html><html lang="${order.language === "en" ? "en" : "sw"}"><head><meta charset="utf-8"><base href="${origin}/"><style>${css.replace(/<\/style/gi, "")}</style></head>` +
        `<body style="margin:0;background:#fff"><div id="print-area">${html}</div></body></html>`,
      { waitUntil: "load", timeout: 30_000 },
    );
    await page.evaluate(() => document.fonts.ready);
    const pdf = await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
    return new NextResponse(Buffer.from(pdf), { headers: { "Content-Type": "application/pdf", "Cache-Control": "no-store" } });
  } finally {
    await browser.close();
  }
}
