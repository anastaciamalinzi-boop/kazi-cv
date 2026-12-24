// Download the contact list as a spreadsheet (CSV). Works when signed in to /admin.
import { listSubscribers, toCsv } from "@/lib/subscribers";
import { isAdmin } from "@/lib/admin-auth";

export async function GET(req: Request) {
  const key = new URL(req.url).searchParams.get("key");
  if (!(await isAdmin(key))) return new Response("Not allowed: sign in at /admin first", { status: 403 });
  const csv = toCsv(await listSubscribers());
  return new Response("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="pata-ajira-orodha-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
