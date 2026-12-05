// Download the contact list as a spreadsheet (CSV). Open: /api/admin/subscribers?key=YOUR_ADMIN_SECRET
import { listSubscribers, toCsv } from "@/lib/subscribers";

export async function GET(req: Request) {
  const key = new URL(req.url).searchParams.get("key");
  if (!process.env.ADMIN_SECRET || key !== process.env.ADMIN_SECRET) return new Response("Not allowed", { status: 403 });
  const csv = toCsv(await listSubscribers());
  return new Response("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="pata-kazi-orodha-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
